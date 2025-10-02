import axios, { AxiosResponse } from 'axios';
import { promises as fs, createWriteStream } from 'fs';
import { join, dirname } from 'path';
import {
  DownloadJob,
  DownloadStatus,
  DownloadQueue,
  HuggingFaceFile
} from '../types';
import { huggingFaceService } from './huggingFaceService';
import { fileSystemService } from './fileSystemService';

export class DownloadService {
  private static instance: DownloadService;
  private downloadQueue: DownloadQueue;
  private activeDownloads: Map<string, AbortController> = new Map();
  private progressCallbacks: Map<string, (job: DownloadJob) => void> = new Map();
  private intervalCallbacks: Map<string, NodeJS.Timer> = new Map();

  static getInstance(): DownloadService {
    if (!DownloadService.instance) {
      DownloadService.instance = new DownloadService();
    }
    return DownloadService.instance;
  }

  constructor() {
    this.downloadQueue = {
      jobs: [],
      activeDownloads: 0,
      maxConcurrentDownloads: 3,
      isPaused: false
    };
  }

  /**
   * Add a model to the download queue
   */
  async downloadModel(
    modelId: string,
    fileName: string,
    options: {
      revision?: string;
      overwrite?: boolean;
      onProgress?: (job: DownloadJob) => void;
    } = {}
  ): Promise<DownloadJob> {
    // Check if file already exists
    if (!options.overwrite && await fileSystemService.modelFileExists(modelId, fileName)) {
      throw new Error(`Model file already exists: ${modelId}/${fileName}`);
    }

    // Get file metadata
    const metadata = await huggingFaceService.getFileMetadata(modelId, fileName, options.revision);

    // Create download job
    const job: DownloadJob = {
      id: this.generateJobId(),
      modelId,
      fileName,
      status: DownloadStatus.QUEUED,
      progress: 0,
      downloadedBytes: 0,
      totalBytes: metadata.size,
      downloadSpeed: 0,
      estimatedTimeRemaining: 0,
      startTime: new Date(),
      localPath: fileSystemService.getModelLocalPath(modelId, fileName)
    };

    // Add to queue
    this.downloadQueue.jobs.push(job);

    // Register progress callback
    if (options.onProgress) {
      this.progressCallbacks.set(job.id, options.onProgress);
    }

    // Start processing queue
    this.processQueue();

    return job;
  }

  /**
   * Get current download queue
   */
  getDownloadQueue(): DownloadQueue {
    return { ...this.downloadQueue };
  }

  /**
   * Get a specific download job
   */
  getDownloadJob(jobId: string): DownloadJob | undefined {
    return this.downloadQueue.jobs.find(job => job.id === jobId);
  }

  /**
   * Pause a download
   */
  pauseDownload(jobId: string): void {
    const job = this.getDownloadJob(jobId);
    if (!job) return;

    if (job.status === DownloadStatus.DOWNLOADING) {
      const controller = this.activeDownloads.get(jobId);
      if (controller) {
        controller.abort();
        this.activeDownloads.delete(jobId);
      }

      job.status = DownloadStatus.PAUSED;
      this.downloadQueue.activeDownloads--;
      this.processQueue();
    }
  }

  /**
   * Resume a paused download
   */
  async resumeDownload(jobId: string): Promise<void> {
    const job = this.getDownloadJob(jobId);
    if (!job || job.status !== DownloadStatus.PAUSED) return;

    job.status = DownloadStatus.QUEUED;
    this.processQueue();
  }

  /**
   * Cancel a download
   */
  cancelDownload(jobId: string): void {
    const job = this.getDownloadJob(jobId);
    if (!job) return;

    if (job.status === DownloadStatus.DOWNLOADING) {
      const controller = this.activeDownloads.get(jobId);
      if (controller) {
        controller.abort();
        this.activeDownloads.delete(jobId);
      }
      this.downloadQueue.activeDownloads--;
    }

    job.status = DownloadStatus.CANCELLED;
    job.endTime = new Date();

    // Clean up partial file
    if (job.localPath) {
      fs.unlink(job.localPath).catch(() => {}); // Ignore errors
    }

    this.processQueue();
  }

  /**
   * Pause all downloads
   */
  pauseAllDownloads(): void {
    this.downloadQueue.isPaused = true;
    this.downloadQueue.jobs
      .filter(job => job.status === DownloadStatus.DOWNLOADING)
      .forEach(job => this.pauseDownload(job.id));
  }

  /**
   * Resume all downloads
   */
  resumeAllDownloads(): void {
    this.downloadQueue.isPaused = false;
    this.downloadQueue.jobs
      .filter(job => job.status === DownloadStatus.PAUSED)
      .forEach(job => this.resumeDownload(job.id));
  }

  /**
   * Cancel all downloads
   */
  cancelAllDownloads(): void {
    this.downloadQueue.jobs
      .filter(job => job.status === DownloadStatus.DOWNLOADING || job.status === DownloadStatus.PAUSED)
      .forEach(job => this.cancelDownload(job.id));
  }

  /**
   * Remove completed/failed downloads from queue
   */
  clearCompletedDownloads(): void {
    this.downloadQueue.jobs = this.downloadQueue.jobs.filter(
      job => job.status !== DownloadStatus.COMPLETED && job.status !== DownloadStatus.FAILED && job.status !== DownloadStatus.CANCELLED
    );
  }

  /**
   * Register progress callback for a download
   */
  onProgress(jobId: string, callback: (job: DownloadJob) => void): void {
    this.progressCallbacks.set(jobId, callback);
  }

  /**
   * Unregister progress callback
   */
  removeProgressCallback(jobId: string): void {
    this.progressCallbacks.delete(jobId);
  }

  /**
   * Process the download queue
   */
  private async processQueue(): Promise<void> {
    if (this.downloadQueue.isPaused) return;

    while (
      this.downloadQueue.activeDownloads < this.downloadQueue.maxConcurrentDownloads &&
      this.downloadQueue.jobs.some(job => job.status === DownloadStatus.QUEUED)
    ) {
      const nextJob = this.downloadQueue.jobs.find(job => job.status === DownloadStatus.QUEUED);
      if (nextJob) {
        this.downloadQueue.activeDownloads++;
        this.executeDownload(nextJob);
      } else {
        break;
      }
    }
  }

  /**
   * Execute a single download
   */
  private async executeDownload(job: DownloadJob): Promise<void> {
    try {
      job.status = DownloadStatus.DOWNLOADING;
      this.notifyProgress(job);

      const controller = new AbortController();
      this.activeDownloads.set(job.id, controller);

      // Ensure target directory exists
      await fs.mkdir(dirname(job.localPath!), { recursive: true });

      // Get download URL
      const downloadUrl = huggingFaceService.getDownloadUrl(job.modelId, job.fileName);

      // Start download with progress tracking
      const response = await axios({
        method: 'GET',
        url: downloadUrl,
        responseType: 'stream',
        signal: controller.signal,
        headers: {
          'User-Agent': 'local-model-trainer/1.0'
        }
      });

      const totalLength = parseInt(response.headers['content-length'] || '0', 10);
      if (totalLength > 0) {
        job.totalBytes = totalLength;
      }

      let downloadedBytes = 0;
      const startTime = Date.now();
      let lastUpdateTime = startTime;
      let lastDownloadedBytes = 0;

      // Create write stream
      const writer = createWriteStream(job.localPath!);

      // Set up progress tracking
      const progressInterval = setInterval(() => {
        const currentTime = Date.now();
        const timeDelta = (currentTime - lastUpdateTime) / 1000; // seconds
        const bytesDelta = downloadedBytes - lastDownloadedBytes;

        if (timeDelta > 0) {
          job.downloadSpeed = bytesDelta / timeDelta;

          if (job.downloadSpeed > 0) {
            const remainingBytes = job.totalBytes - downloadedBytes;
            job.estimatedTimeRemaining = remainingBytes / job.downloadSpeed;
          }
        }

        job.progress = job.totalBytes > 0 ? (downloadedBytes / job.totalBytes) * 100 : 0;
        job.downloadedBytes = downloadedBytes;

        lastUpdateTime = currentTime;
        lastDownloadedBytes = downloadedBytes;

        this.notifyProgress(job);
      }, 1000);

      this.intervalCallbacks.set(job.id, progressInterval);

      // Pipe the response stream to file
      response.data.on('data', (chunk: Buffer) => {
        downloadedBytes += chunk.length;
        writer.write(chunk);
      });

      response.data.on('end', async () => {
        clearInterval(progressInterval);
        this.intervalCallbacks.delete(job.id);
        writer.end();

        job.status = DownloadStatus.COMPLETED;
        job.progress = 100;
        job.downloadedBytes = downloadedBytes;
        job.endTime = new Date();
        job.downloadSpeed = 0;
        job.estimatedTimeRemaining = 0;

        this.activeDownloads.delete(job.id);
        this.downloadQueue.activeDownloads--;
        this.notifyProgress(job);
        this.processQueue();
      });

      response.data.on('error', (error: Error) => {
        clearInterval(progressInterval);
        this.intervalCallbacks.delete(job.id);
        writer.destroy();

        this.handleDownloadError(job, error);
      });

      writer.on('error', (error: Error) => {
        clearInterval(progressInterval);
        this.intervalCallbacks.delete(job.id);
        response.data.destroy();

        this.handleDownloadError(job, error);
      });

    } catch (error) {
      this.handleDownloadError(job, error instanceof Error ? error : new Error('Unknown download error'));
    }
  }

  /**
   * Handle download errors
   */
  private handleDownloadError(job: DownloadJob, error: Error): void {
    if (job.status === DownloadStatus.CANCELLED) return;

    job.status = DownloadStatus.FAILED;
    job.error = error.message;
    job.endTime = new Date();
    job.downloadSpeed = 0;
    job.estimatedTimeRemaining = 0;

    this.activeDownloads.delete(job.id);
    this.downloadQueue.activeDownloads--;

    // Clean up partial file
    if (job.localPath) {
      fs.unlink(job.localPath).catch(() => {}); // Ignore errors
    }

    this.notifyProgress(job);
    this.processQueue();
  }

  /**
   * Notify progress callbacks
   */
  private notifyProgress(job: DownloadJob): void {
    const callback = this.progressCallbacks.get(job.id);
    if (callback) {
      try {
        callback(job);
      } catch (error) {
        console.error('Error in progress callback:', error);
      }
    }
  }

  /**
   * Generate a unique job ID
   */
  private generateJobId(): string {
    return `download_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get download statistics
   */
  getDownloadStats(): {
    total: number;
    queued: number;
    downloading: number;
    paused: number;
    completed: number;
    failed: number;
    cancelled: number;
    totalDownloaded: number;
    totalSize: number;
    averageSpeed: number;
  } {
    const jobs = this.downloadQueue.jobs;
    const activeJobs = jobs.filter(job => job.status === DownloadStatus.DOWNLOADING);

    return {
      total: jobs.length,
      queued: jobs.filter(job => job.status === DownloadStatus.QUEUED).length,
      downloading: activeJobs.length,
      paused: jobs.filter(job => job.status === DownloadStatus.PAUSED).length,
      completed: jobs.filter(job => job.status === DownloadStatus.COMPLETED).length,
      failed: jobs.filter(job => job.status === DownloadStatus.FAILED).length,
      cancelled: jobs.filter(job => job.status === DownloadStatus.CANCELLED).length,
      totalDownloaded: jobs.reduce((sum, job) => sum + job.downloadedBytes, 0),
      totalSize: jobs.reduce((sum, job) => sum + job.totalBytes, 0),
      averageSpeed: activeJobs.length > 0
        ? activeJobs.reduce((sum, job) => sum + job.downloadSpeed, 0) / activeJobs.length
        : 0
    };
  }

  /**
   * Set maximum concurrent downloads
   */
  setMaxConcurrentDownloads(max: number): void {
    this.downloadQueue.maxConcurrentDownloads = Math.max(1, max);
    this.processQueue();
  }

  /**
   * Check if there are any active downloads
   */
  hasActiveDownloads(): boolean {
    return this.downloadQueue.jobs.some(
      job => job.status === DownloadStatus.DOWNLOADING || job.status === DownloadStatus.QUEUED
    );
  }

  /**
   * Get estimated completion time for all queued downloads
   */
  getEstimatedCompletionTime(): Date | null {
    const queuedJobs = this.downloadQueue.jobs.filter(
      job => job.status === DownloadStatus.QUEUED || job.status === DownloadStatus.DOWNLOADING
    );

    if (queuedJobs.length === 0) return null;

    let totalRemainingTime = 0;

    // For downloading jobs, use their estimated time remaining
    queuedJobs
      .filter(job => job.status === DownloadStatus.DOWNLOADING)
      .forEach(job => {
        totalRemainingTime += job.estimatedTimeRemaining;
      });

    // For queued jobs, estimate based on file size and average speed
    const averageSpeed = this.getDownloadStats().averageSpeed;
    if (averageSpeed > 0) {
      queuedJobs
        .filter(job => job.status === DownloadStatus.QUEUED)
        .forEach(job => {
          totalRemainingTime += job.totalBytes / averageSpeed;
        });
    }

    return new Date(Date.now() + totalRemainingTime * 1000);
  }

  /**
   * Cleanup old completed downloads (older than 24 hours)
   */
  cleanupOldDownloads(): void {
    const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);

    this.downloadQueue.jobs = this.downloadQueue.jobs.filter(job => {
      const shouldKeep =
        job.status === DownloadStatus.QUEUED ||
        job.status === DownloadStatus.DOWNLOADING ||
        job.status === DownloadStatus.PAUSED ||
        (job.endTime && job.endTime.getTime() > twentyFourHoursAgo);

      if (!shouldKeep) {
        this.progressCallbacks.delete(job.id);
        this.intervalCallbacks.delete(job.id);
      }

      return shouldKeep;
    });
  }
}

export const downloadService = DownloadService.getInstance();