import React, { useState, useEffect } from 'react';
import { DownloadJob, DownloadStatus, DownloadQueue } from '../types';
import { localApi } from '../services/localApi';
import Card from './ui/Card';
import Button from './ui/Button';
import Badge from './ui/Badge';
import ProgressBar from './ui/ProgressBar';
import Modal from './ui/Modal';

interface DownloadQueueManagerProps {
  isOpen: boolean;
  onClose: () => void;
}

const DownloadQueueManager: React.FC<DownloadQueueManagerProps> = ({ isOpen, onClose }) => {
  const [downloadQueue, setDownloadQueue] = useState<DownloadQueue | null>(null);
  const [downloadStats, setDownloadStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [maxConcurrent, setMaxConcurrent] = useState(3);

  useEffect(() => {
    if (isOpen) {
      loadDownloadQueue();
      const interval = setInterval(loadDownloadQueue, 1000); // Update every second
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const loadDownloadQueue = async () => {
    try {
      const [queue, stats] = await Promise.all([
        localApi.getDownloadQueue(),
        localApi.getDownloadStats()
      ]);
      setDownloadQueue(queue);
      setDownloadStats(stats);
      setLoading(false);
    } catch (error) {
      console.error('Error loading download queue:', error);
      setLoading(false);
    }
  };

  const handlePauseDownload = async (jobId: string) => {
    try {
      await localApi.pauseDownload(jobId);
      loadDownloadQueue();
    } catch (error) {
      console.error('Error pausing download:', error);
    }
  };

  const handleResumeDownload = async (jobId: string) => {
    try {
      await localApi.resumeDownload(jobId);
      loadDownloadQueue();
    } catch (error) {
      console.error('Error resuming download:', error);
    }
  };

  const handleCancelDownload = (jobId: string) => {
    try {
      localApi.cancelDownload(jobId);
      loadDownloadQueue();
    } catch (error) {
      console.error('Error canceling download:', error);
    }
  };

  const handlePauseAll = () => {
    try {
      localApi.pauseAllDownloads();
      loadDownloadQueue();
    } catch (error) {
      console.error('Error pausing all downloads:', error);
    }
  };

  const handleResumeAll = () => {
    try {
      localApi.resumeAllDownloads();
      loadDownloadQueue();
    } catch (error) {
      console.error('Error resuming all downloads:', error);
    }
  };

  const handleCancelAll = () => {
    if (window.confirm('Are you sure you want to cancel all downloads?')) {
      try {
        localApi.cancelAllDownloads();
        loadDownloadQueue();
      } catch (error) {
        console.error('Error canceling all downloads:', error);
      }
    }
  };

  const handleClearCompleted = () => {
    try {
      localApi.clearCompletedDownloads();
      loadDownloadQueue();
    } catch (error) {
      console.error('Error clearing completed downloads:', error);
    }
  };

  const handleMaxConcurrentChange = (value: number) => {
    setMaxConcurrent(value);
    try {
      localApi.setMaxConcurrentDownloads(value);
      loadDownloadQueue();
    } catch (error) {
      console.error('Error setting max concurrent downloads:', error);
    }
  };

  const formatSpeed = (bytesPerSecond: number): string => {
    const units = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
    let speed = bytesPerSecond;
    let unitIndex = 0;

    while (speed >= 1024 && unitIndex < units.length - 1) {
      speed /= 1024;
      unitIndex++;
    }

    return `${speed.toFixed(1)} ${units[unitIndex]}`;
  };

  const formatTime = (seconds: number): string => {
    if (seconds < 60) return `${Math.round(seconds)}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    return `${Math.round(seconds / 3600)}h`;
  };

  const getStatusColor = (status: DownloadStatus) => {
    switch (status) {
      case DownloadStatus.DOWNLOADING: return 'blue';
      case DownloadStatus.COMPLETED: return 'green';
      case DownloadStatus.FAILED: return 'red';
      case DownloadStatus.PAUSED: return 'yellow';
      case DownloadStatus.QUEUED: return 'gray';
      case DownloadStatus.CANCELLED: return 'gray';
      default: return 'gray';
    }
  };

  const getStatusText = (status: DownloadStatus) => {
    switch (status) {
      case DownloadStatus.DOWNLOADING: return 'Downloading';
      case DownloadStatus.COMPLETED: return 'Completed';
      case DownloadStatus.FAILED: return 'Failed';
      case DownloadStatus.PAUSED: return 'Paused';
      case DownloadStatus.QUEUED: return 'Queued';
      case DownloadStatus.CANCELLED: return 'Cancelled';
      default: return 'Unknown';
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Download Queue" size="large">
      <div className="space-y-6">
        {/* Statistics */}
        {downloadStats && (
          <Card>
            <h3 className="font-semibold mb-4">Download Statistics</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-400">{downloadStats.total}</div>
                <div className="text-sm text-gray-400">Total Jobs</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">{downloadStats.completed}</div>
                <div className="text-sm text-gray-400">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-400">{downloadStats.downloading}</div>
                <div className="text-sm text-gray-400">Downloading</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-400">{downloadStats.queued}</div>
                <div className="text-sm text-gray-400">Queued</div>
              </div>
            </div>

            {downloadStats.averageSpeed > 0 && (
              <div className="mt-4 text-center">
                <div className="text-lg font-semibold text-primary-400">
                  Average Speed: {formatSpeed(downloadStats.averageSpeed)}
                </div>
                <div className="text-sm text-gray-400">
                  {downloadStats.totalDownloaded > 0 && (
                    <>Downloaded: {(downloadStats.totalDownloaded / 1024 / 1024 / 1024).toFixed(2)} GB</>
                  )}
                  {downloadStats.totalSize > 0 && (
                    <> / {(downloadStats.totalSize / 1024 / 1024 / 1024).toFixed(2)} GB</>
                  )}
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Controls */}
        <Card>
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handlePauseAll}
                disabled={!downloadQueue?.jobs.some(job => job.status === DownloadStatus.DOWNLOADING)}
              >
                Pause All
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleResumeAll}
                disabled={!downloadQueue?.jobs.some(job => job.status === DownloadStatus.PAUSED)}
              >
                Resume All
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleCancelAll}
                disabled={!downloadQueue?.jobs.some(job =>
                  job.status === DownloadStatus.DOWNLOADING || job.status === DownloadStatus.QUEUED
                )}
              >
                Cancel All
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleClearCompleted}
                disabled={!downloadQueue?.jobs.some(job =>
                  job.status === DownloadStatus.COMPLETED || job.status === DownloadStatus.FAILED
                )}
              >
                Clear Completed
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-400">Max concurrent:</span>
              <select
                value={maxConcurrent}
                onChange={(e) => handleMaxConcurrentChange(parseInt(e.target.value))}
                className="px-2 py-1 bg-gray-800 border border-gray-700 rounded text-sm"
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={10}>10</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Download List */}
        <Card>
          <h3 className="font-semibold mb-4">Downloads</h3>
          {loading ? (
            <div className="text-center py-8 text-gray-400">Loading downloads...</div>
          ) : !downloadQueue?.jobs.length ? (
            <div className="text-center py-8 text-gray-400">No downloads in queue</div>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {downloadQueue.jobs.map((job) => (
                <div key={job.id} className="border border-gray-700 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="font-medium text-sm">{job.modelId}</div>
                      <div className="text-xs text-gray-400 font-mono">{job.fileName}</div>
                    </div>
                    <Badge color={getStatusColor(job.status)} size="sm">
                      {getStatusText(job.status)}
                    </Badge>
                  </div>

                  {/* Progress Bar */}
                  {job.status === DownloadStatus.DOWNLOADING && (
                    <div className="mb-2">
                      <ProgressBar progress={job.progress} />
                    </div>
                  )}

                  {/* Download Details */}
                  <div className="flex justify-between items-center text-xs text-gray-400 mb-2">
                    <div>
                      {job.status === DownloadStatus.DOWNLOADING && (
                        <>
                          <span>{formatSpeed(job.downloadSpeed)}</span>
                          {job.estimatedTimeRemaining > 0 && (
                            <span className="ml-2">• {formatTime(job.estimatedTimeRemaining)} remaining</span>
                          )}
                        </>
                      )}
                      {job.status === DownloadStatus.COMPLETED && job.endTime && (
                        <span>Completed in {formatTime((job.endTime.getTime() - job.startTime.getTime()) / 1000)}</span>
                      )}
                      {job.status === DownloadStatus.FAILED && job.error && (
                        <span className="text-red-400">Error: {job.error}</span>
                      )}
                    </div>
                    <div>
                      {job.totalBytes > 0 && (
                        <span>
                          {(job.downloadedBytes / 1024 / 1024 / 1024).toFixed(2)} / {(job.totalBytes / 1024 / 1024 / 1024).toFixed(2)} GB
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    {job.status === DownloadStatus.DOWNLOADING && (
                      <Button size="sm" variant="secondary" onClick={() => handlePauseDownload(job.id)}>
                        Pause
                      </Button>
                    )}
                    {job.status === DownloadStatus.PAUSED && (
                      <Button size="sm" variant="primary" onClick={() => handleResumeDownload(job.id)}>
                        Resume
                      </Button>
                    )}
                    {(job.status === DownloadStatus.DOWNLOADING || job.status === DownloadStatus.QUEUED || job.status === DownloadStatus.PAUSED) && (
                      <Button size="sm" variant="danger" onClick={() => handleCancelDownload(job.id)}>
                        Cancel
                      </Button>
                    )}
                    {job.status === DownloadStatus.COMPLETED && job.localPath && (
                      <Button size="sm" variant="secondary" disabled>
                        ✓ Downloaded
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Close Button */}
        <div className="flex justify-end">
          <Button onClick={onClose}>Close</Button>
        </div>
      </div>
    </Modal>
  );
};

export default DownloadQueueManager;