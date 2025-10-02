
export type Page = 'dashboard' | 'models' | 'datasets' | 'new_training' | 'monitoring';

export enum ModelFormat {
  GGUF = 'GGUF',
  SAFETENSORS = 'Safetensors',
  PYTORCH = 'PyTorch',
  TRANSFORMERS = 'Transformers',
  OTHER = 'Other',
}

export enum Quantization {
  Q4_K_M = 'Q4_K_M',
  Q5_K_M = 'Q5_K_M',
  Q8_0 = 'Q8_0',
  FP16 = 'FP16',
  FP32 = 'FP32',
  NONE = 'None',
}

export interface Model {
  id: string;
  name: string;
  format: ModelFormat;
  quantization: Quantization;
  size: string;
  path: string;
  tags: string[];
}

export enum DatasetFormat {
    CSV = 'CSV',
    JSONL = 'JSONL',
    PARQUET = 'Parquet'
}

export interface Dataset {
  id: string;
  name: string;
  format: DatasetFormat;
  size: string;
  rows: number;
  path: string;
}

export enum TrainingStatus {
    PENDING = 'Pending',
    RUNNING = 'Running',
    COMPLETED = 'Completed',
    FAILED = 'Failed'
}

export interface TrainingMetric {
  step: number;
  epoch: number;
  loss: number;
  val_loss?: number;
  learning_rate?: number;
  timestamp: Date;
}

export interface TrainingCheckpoint {
  id: string;
  epoch: number;
  step: number;
  loss: number;
  val_loss?: number;
  modelPath: string;
  createdAt: Date;
  isBest: boolean;
}

export interface ResourceUsage {
  cpu: number; // percentage
  memory: number; // percentage, used/total
  gpu?: {
    utilization: number; // percentage
    memory: number; // percentage, used/total
    temperature?: number; // celsius
    power?: number; // watts
  };
  disk: number; // percentage, used/total
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface TrainingEstimation {
  estimatedTime: number; // minutes
  estimatedMemory: string; // GB
  recommendedBatchSize: number;
  hardwareRequirements: {
    minMemory: string; // GB
    recommendedMemory: string; // GB
    gpuRecommended: boolean;
  };
}

export interface TrainingJob {
  id: string;
  newModelName: string;
  baseModelId: string;
  datasetId: string;
  status: TrainingStatus;
  progress: number; // 0-100
  epochs: number;
  learningRate: number;
  batchSize: number;
  validationSplit?: number; // 0-1
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  logs: string[];
  metrics: TrainingMetric[];
  checkpoints?: TrainingCheckpoint[];
  resourceUsage?: ResourceUsage;
  currentEpoch?: number;
  totalSteps?: number;
  completedSteps?: number;
  estimatedCompletion?: Date;
  errorMessage?: string;
}

export interface AdvancedTrainingConfig {
  baseModelId: string;
  datasetId: string;
  newModelName: string;
  epochs: number;
  learningRate: number;
  batchSize: number;
  validationSplit: number; // 0-1
  saveEvery: number; // epochs
  evalEvery: number; // steps
  warmupSteps: number;
  weightDecay: number;
  gradientClipping: number;
  lrScheduler: 'linear' | 'cosine' | 'constant';
  mixedPrecision: boolean;
  gradientAccumulationSteps: number;
  maxGradNorm: number;
  seed?: number;
}



export interface TrainingJobConfig {
  baseModelId: string;
  datasetId: string;
  newModelName: string;
  epochs: number;
  learningRate: number;
  batchSize: number;
  validationSplit?: number;
  saveEvery?: number;
  evalEvery?: number;
  warmupSteps?: number;
  weightDecay?: number;
  gradientClipping?: number;
  lrScheduler?: 'linear' | 'cosine' | 'constant';
  mixedPrecision?: boolean;
  gradientAccumulationSteps?: number;
  maxGradNorm?: number;
  seed?: number;
}

// HuggingFace related types
export interface HuggingFaceModel {
  id: string;
  author: string;
  createdAt: string;
  lastModified: string;
  downloads: number;
  likes: number;
  modelId: string;
  sha: string;
  tags: string[];
  siblings: HuggingFaceFile[];
  private: boolean;
  pipeline_tag?: string;
  library_name?: string;
  tagsData?: {
    [key: string]: any;
  };
  cardData?: {
    [key: string]: any;
  };
}

export interface HuggingFaceFile {
  rfilename: string;
  size?: number;
  lfs?: {
    sha256: string;
    size: number;
    oid: string;
    pointerSize: number;
  };
  commit?: {
    rfilename: string;
    lfs?: {
      sha256: string;
      size: number;
      oid: string;
      pointerSize: number;
    };
    downloadUrl?: string;
  };
}

export interface DownloadJob {
  id: string;
  modelId: string;
  fileName: string;
  status: DownloadStatus;
  progress: number;
  downloadedBytes: number;
  totalBytes: number;
  downloadSpeed: number; // bytes per second
  estimatedTimeRemaining: number; // seconds
  startTime: Date;
  endTime?: Date;
  error?: string;
  localPath?: string;
  resumeUrl?: string;
}

export enum DownloadStatus {
  QUEUED = 'queued',
  DOWNLOADING = 'downloading',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

export interface ModelSearchFilters {
  query?: string;
  tags?: string[];
  author?: string;
  library?: string;
  pipeline_tag?: string;
  sort?: 'downloads' | 'likes' | 'created' | 'modified';
  order?: 'asc' | 'desc';
  limit?: number;
}

export interface ModelSearchResult {
  models: HuggingFaceModel[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FileSystemModel {
  id: string;
  name: string;
  path: string;
  format: ModelFormat;
  quantization: Quantization;
  size: string;
  sizeBytes: number;
  tags: string[];
  author: string;
  modelId: string;
  createdAt: Date;
  lastModified: Date;
  metadata: {
    [key: string]: any;
  };
}

export interface DownloadQueue {
  jobs: DownloadJob[];
  activeDownloads: number;
  maxConcurrentDownloads: number;
  isPaused: boolean;
}

export interface ModelValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ModelValidationResult {
  isValid: boolean;
  errors: ModelValidationError[];
  warnings: ModelValidationError[];
  detectedFormat?: ModelFormat;
  detectedQuantization?: Quantization;
  modelSize?: number;
}
