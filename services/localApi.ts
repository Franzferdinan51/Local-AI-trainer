import { Model, Dataset, TrainingJob, ModelFormat, Quantization, DatasetFormat, TrainingStatus, TrainingJobConfig, TrainingMetric, TrainingCheckpoint, ResourceUsage, ValidationError, TrainingEstimation, FileSystemModel, HuggingFaceModel, ModelSearchFilters, ModelSearchResult, DownloadJob, DownloadQueue } from '../types';
import { huggingFaceService } from './huggingFaceService';
import { fileSystemService } from './fileSystemService';
import { downloadService } from './downloadService';

let MOCK_MODELS: Model[] = [
  { id: '1', name: 'Qwen/Qwen2-7B-Instruct-GGUF', format: ModelFormat.GGUF, quantization: Quantization.Q4_K_M, size: '4.9 GB', path: '/models/qwen2-7b-instruct.gguf', tags: ['instruct', 'qwen2', '7b'] },
  { id: '2', name: 'microsoft/Phi-3-mini-4k-instruct', format: ModelFormat.SAFETENSORS, quantization: Quantization.FP16, size: '7.5 GB', path: '/models/phi-3-mini-4k', tags: ['instruct', 'phi-3', '3.8b'] },
  { id: '3', name: 'meta-llama/Meta-Llama-3-8B-Instruct', format: ModelFormat.TRANSFORMERS, quantization: Quantization.FP16, size: '16.2 GB', path: '/models/llama-3-8b-instruct', tags: ['instruct', 'llama-3', '8b'] },
  { id: '4', name: 'local-model/gpt-oss-20b-finetuned', format: ModelFormat.GGUF, quantization: Quantization.Q5_K_M, size: '15.1 GB', path: '/models/gpt-oss-20b-finetuned.gguf', tags: ['finetune', '20b'] },
];

let MOCK_DATASETS: Dataset[] = [
  { id: 'ds1', name: 'alpaca_data_cleaned.jsonl', format: DatasetFormat.JSONL, size: '21 MB', rows: 52002, path: '/datasets/alpaca_data.jsonl' },
  { id: 'ds2', name: 'dolly_v2_15k.csv', format: DatasetFormat.CSV, size: '11 MB', rows: 15011, path: '/datasets/dolly_v2_15k.csv' },
  { id: 'ds3', name: 'squad_v2_train.parquet', format: DatasetFormat.PARQUET, size: '30 MB', rows: 130319, path: '/datasets/squad_v2_train.parquet' },
];

// Enhanced mock jobs with realistic data
let MOCK_JOBS: TrainingJob[] = [
    {
        id: 'job1',
        newModelName: 'Llama-3-8B-Storywriter',
        baseModelId: '3',
        datasetId: 'ds1',
        status: TrainingStatus.COMPLETED,
        progress: 100,
        epochs: 3,
        learningRate: 2e-5,
        batchSize: 4,
        validationSplit: 0.1,
        createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
        startedAt: new Date(Date.now() - 2.9 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
        logs: [
            '[2024-01-15 10:00:00] Job initialized',
            '[2024-01-15 10:00:05] Loading base model: meta-llama/Meta-Llama-3-8B-Instruct',
            '[2024-01-15 10:00:45] Model loaded successfully (16.2 GB)',
            '[2024-01-15 10:00:50] Loading dataset: alpaca_data_cleaned.jsonl',
            '[2024-01-15 10:01:00] Dataset loaded: 52,002 samples',
            '[2024-01-15 10:01:05] Splitting dataset: 46,802 train, 5,200 validation',
            '[2024-01-15 10:01:10] Starting training with 4 GPU(s)',
            '[2024-01-15 10:01:15] Epoch 1/3 - Starting...',
            '[2024-01-15 10:15:30] Epoch 1/3 - Loss: 0.8743, Val Loss: 0.8921',
            '[2024-01-15 10:15:35] Checkpoint saved: checkpoint_epoch_1',
            '[2024-01-15 10:15:40] Epoch 2/3 - Starting...',
            '[2024-01-15 10:29:45] Epoch 2/3 - Loss: 0.6521, Val Loss: 0.6689',
            '[2024-01-15 10:29:50] Checkpoint saved: checkpoint_epoch_2',
            '[2024-01-15 10:29:55] Epoch 3/3 - Starting...',
            '[2024-01-15 10:43:12] Epoch 3/3 - Loss: 0.5187, Val Loss: 0.5345',
            '[2024-01-15 10:43:15] Saving final model...',
            '[2024-01-15 10:43:45] Training completed successfully'
        ],
        metrics: Array.from({length: 90}, (_, i) => {
            const epoch = Math.floor(i / 30) + 1;
            const baseLoss = 0.9 - (epoch - 1) * 0.2;
            const stepInEpoch = i % 30;
            const loss = baseLoss - (stepInEpoch * 0.01) + (Math.random() * 0.05 - 0.025);
            const valLoss = loss + 0.02 + (Math.random() * 0.03 - 0.015);
            return {
                step: i + 1,
                epoch,
                loss: Math.max(0.1, parseFloat(loss.toFixed(4))),
                val_loss: Math.max(0.1, parseFloat(valLoss.toFixed(4))),
                learning_rate: 2e-5 * (1 - (i / 90)),
                timestamp: new Date(Date.now() - (90 - i) * 60000)
            };
        }),
        checkpoints: [
            {
                id: 'ckpt_1',
                epoch: 1,
                step: 30,
                loss: 0.8743,
                val_loss: 0.8921,
                modelPath: '/models/checkpoints/Llama-3-8B-Storywriter_epoch_1',
                createdAt: new Date(Date.now() - 2.5 * 60 * 60 * 1000),
                isBest: false
            },
            {
                id: 'ckpt_2',
                epoch: 2,
                step: 60,
                loss: 0.6521,
                val_loss: 0.6689,
                modelPath: '/models/checkpoints/Llama-3-8B-Storywriter_epoch_2',
                createdAt: new Date(Date.now() - 1.8 * 60 * 60 * 1000),
                isBest: false
            },
            {
                id: 'ckpt_final',
                epoch: 3,
                step: 90,
                loss: 0.5187,
                val_loss: 0.5345,
                modelPath: '/models/final/Llama-3-8B-Storywriter',
                createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
                isBest: true
            }
        ],
        currentEpoch: 3,
        totalSteps: 90,
        completedSteps: 90
    },
    {
        id: 'job2',
        newModelName: 'Phi-3-Code-Helper',
        baseModelId: '2',
        datasetId: 'ds2',
        status: TrainingStatus.RUNNING,
        progress: 67,
        epochs: 5,
        learningRate: 3e-5,
        batchSize: 2,
        validationSplit: 0.15,
        createdAt: new Date(Date.now() - 45 * 60 * 1000),
        startedAt: new Date(Date.now() - 44 * 60 * 1000),
        logs: [
            '[2024-01-15 11:00:00] Job initialized',
            '[2024-01-15 11:00:05] Loading base model: microsoft/Phi-3-mini-4k-instruct',
            '[2024-01-15 11:00:25] Model loaded successfully (7.5 GB)',
            '[2024-01-15 11:00:30] Loading dataset: dolly_v2_15k.csv',
            '[2024-01-15 11:00:35] Dataset loaded: 15,011 samples',
            '[2024-01-15 11:00:40] Splitting dataset: 12,759 train, 2,252 validation',
            '[2024-01-15 11:00:45] Starting training with 2 GPU(s)',
            '[2024-01-15 11:00:50] Epoch 1/5 - Starting...',
            '[2024-01-15 11:08:15] Epoch 1/5 - Loss: 1.2134, Val Loss: 1.2456',
            '[2024-01-15 11:08:20] Checkpoint saved: checkpoint_epoch_1',
            '[2024-01-15 11:08:25] Epoch 2/5 - Starting...',
            '[2024-01-15 11:15:40] Epoch 2/5 - Loss: 0.9821, Val Loss: 1.0089',
            '[2024-01-15 11:15:45] Epoch 3/5 - Starting...',
            '[2024-01-15 11:22:12] Epoch 3/5 - Loss: 0.8156, Val Loss: 0.8398'
        ],
        metrics: Array.from({length: 60}, (_, i) => {
            const epoch = Math.floor(i / 20) + 1;
            const baseLoss = 1.3 - (epoch - 1) * 0.15;
            const stepInEpoch = i % 20;
            const loss = baseLoss - (stepInEpoch * 0.008) + (Math.random() * 0.04 - 0.02);
            const valLoss = loss + 0.025 + (Math.random() * 0.02 - 0.01);
            return {
                step: i + 1,
                epoch,
                loss: Math.max(0.1, parseFloat(loss.toFixed(4))),
                val_loss: Math.max(0.1, parseFloat(valLoss.toFixed(4))),
                learning_rate: 3e-5 * (1 - (i / 100)),
                timestamp: new Date(Date.now() - (60 - i) * 45000)
            };
        }),
        checkpoints: [
            {
                id: 'ckpt_1',
                epoch: 1,
                step: 20,
                loss: 1.2134,
                val_loss: 1.2456,
                modelPath: '/models/checkpoints/Phi-3-Code-Helper_epoch_1',
                createdAt: new Date(Date.now() - 35 * 60 * 1000),
                isBest: false
            },
            {
                id: 'ckpt_2',
                epoch: 2,
                step: 40,
                loss: 0.9821,
                val_loss: 1.0089,
                modelPath: '/models/checkpoints/Phi-3-Code-Helper_epoch_2',
                createdAt: new Date(Date.now() - 25 * 60 * 1000),
                isBest: true
            }
        ],
        resourceUsage: {
            cpu: 65,
            memory: 78,
            gpu: {
                utilization: 82,
                memory: 68,
                temperature: 71,
                power: 245
            },
            disk: 45
        },
        currentEpoch: 3,
        totalSteps: 100,
        completedSteps: 67,
        estimatedCompletion: new Date(Date.now() + 15 * 60 * 1000)
    },
    {
        id: 'job3',
        newModelName: 'Qwen2-7B-QA-Bot',
        baseModelId: '1',
        datasetId: 'ds3',
        status: TrainingStatus.FAILED,
        progress: 25,
        epochs: 3,
        learningRate: 1e-5,
        batchSize: 8,
        validationSplit: 0.2,
        createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
        startedAt: new Date(Date.now() - 4.9 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 4.5 * 60 * 60 * 1000),
        logs: [
            '[2024-01-15 09:00:00] Job initialized',
            '[2024-01-15 09:00:05] Loading base model: Qwen/Qwen2-7B-Instruct-GGUF',
            '[2024-01-15 09:00:15] Model loaded successfully (4.9 GB)',
            '[2024-01-15 09:00:20] Loading dataset: squad_v2_train.parquet',
            '[2024-01-15 09:00:30] Dataset loaded: 130,319 samples',
            '[2024-01-15 09:00:35] Splitting dataset: 104,255 train, 26,064 validation',
            '[2024-01-15 09:00:40] Starting training with batch size 8',
            '[2024-01-15 09:00:45] Epoch 1/3 - Starting...',
            '[2024-01-15 09:08:20] CUDA out of memory',
            '[2024-01-15 09:08:21] Error: GPU memory insufficient. Try reducing batch size or using gradient accumulation.',
            '[2024-01-15 09:08:22] Training failed'
        ],
        metrics: Array.from({length: 12}, (_, i) => {
            const loss = 1.5 - (i * 0.02) + (Math.random() * 0.08 - 0.04);
            const valLoss = loss + 0.03 + (Math.random() * 0.02 - 0.01);
            return {
                step: i + 1,
                epoch: 1,
                loss: Math.max(0.1, parseFloat(loss.toFixed(4))),
                val_loss: Math.max(0.1, parseFloat(valLoss.toFixed(4))),
                learning_rate: 1e-5,
                timestamp: new Date(Date.now() - (12 - i) * 300000)
            };
        }),
        errorMessage: 'CUDA out of memory. Try reducing batch size or using gradient accumulation.',
        currentEpoch: 1,
        totalSteps: 150,
        completedSteps: 12
    },
];

const simulateDelay = <T,>(data: T, delay = 500): Promise<T> =>
  new Promise(resolve => setTimeout(() => resolve(data), delay));

// Helper functions for realistic simulation
const generateRealisticLossCurve = (startLoss: number, epochs: number, stepsPerEpoch: number) => {
  const metrics: TrainingMetric[] = [];
  let currentLoss = startLoss;

  for (let epoch = 1; epoch <= epochs; epoch++) {
    const epochDecay = 1 / Math.pow(epoch, 0.5); // Learning rate decay

    for (let step = 0; step < stepsPerEpoch; step++) {
      // Simulate realistic loss with noise and plateaus
      const stepProgress = step / stepsPerEpoch;
      const noise = (Math.random() - 0.5) * 0.02;
      const plateauEffect = Math.sin(stepProgress * Math.PI) * 0.01;

      currentLoss = currentLoss * 0.98 + noise + plateauEffect;
      currentLoss = Math.max(0.05, currentLoss); // Minimum loss

      const valLoss = currentLoss + 0.01 + (Math.random() - 0.5) * 0.015;

      metrics.push({
        step: (epoch - 1) * stepsPerEpoch + step + 1,
        epoch,
        loss: parseFloat(currentLoss.toFixed(4)),
        val_loss: parseFloat(valLoss.toFixed(4)),
        learning_rate: 2e-5 * epochDecay,
        timestamp: new Date()
      });
    }
  }

  return metrics;
};

const validateTrainingConfig = (config: TrainingJobConfig): ValidationError[] => {
  const errors: ValidationError[] = [];
  const model = MOCK_MODELS.find(m => m.id === config.baseModelId);
  const dataset = MOCK_DATASETS.find(d => d.id === config.datasetId);

  if (!model) {
    errors.push({ field: 'baseModelId', message: 'Model not found', severity: 'error' });
  }

  if (!dataset) {
    errors.push({ field: 'datasetId', message: 'Dataset not found', severity: 'error' });
  }

  if (!config.newModelName || config.newModelName.trim().length < 3) {
    errors.push({ field: 'newModelName', message: 'Model name must be at least 3 characters', severity: 'error' });
  }

  if (config.epochs < 1 || config.epochs > 100) {
    errors.push({ field: 'epochs', message: 'Epochs must be between 1 and 100', severity: 'error' });
  }

  if (config.learningRate <= 0 || config.learningRate > 1e-2) {
    errors.push({ field: 'learningRate', message: 'Learning rate must be between 0 and 0.01', severity: 'error' });
  }

  if (config.batchSize < 1 || config.batchSize > 128) {
    errors.push({ field: 'batchSize', message: 'Batch size must be between 1 and 128', severity: 'error' });
  }

  // Warnings for suboptimal configurations
  if (config.learningRate > 1e-4) {
    errors.push({ field: 'learningRate', message: 'High learning rate may cause unstable training', severity: 'warning' });
  }

  if (config.batchSize > 32 && model) {
    errors.push({ field: 'batchSize', message: 'Large batch size may require more GPU memory', severity: 'warning' });
  }

  if (dataset && dataset.rows < 1000) {
    errors.push({ field: 'datasetId', message: 'Small dataset may lead to overfitting', severity: 'warning' });
  }

  return errors;
};

const estimateTrainingResources = (config: TrainingJobConfig): TrainingEstimation => {
  const model = MOCK_MODELS.find(m => m.id === config.baseModelId);
  const dataset = MOCK_DATASETS.find(d => d.id === config.datasetId);

  const modelSizeGB = model ? parseFloat(model.size) : 10;
  const datasetSizeMB = dataset ? parseFloat(dataset.size) : 20;
  const effectiveBatchSize = config.batchSize * (config.gradientAccumulationSteps || 1);

  // Memory estimation (model + gradients + optimizer + data)
  const baseMemory = modelSizeGB;
  const gradientMemory = baseMemory * 2;
  const optimizerMemory = baseMemory * 4;
  const dataMemory = (datasetSizeMB / 1024) * 0.1; // 10% of dataset for batching
  const totalMemory = baseMemory + gradientMemory + optimizerMemory + dataMemory;

  // Time estimation based on dataset size and model complexity
  const trainingSteps = (dataset?.rows || 10000) / effectiveBatchSize * config.epochs;
  const timePerStep = modelSizeGB * 0.5; // Larger models take longer per step
  const estimatedMinutes = Math.ceil(trainingSteps * timePerStep / 60);

  return {
    estimatedTime: estimatedMinutes,
    estimatedMemory: `${totalMemory.toFixed(1)} GB`,
    recommendedBatchSize: Math.min(16, Math.max(1, Math.floor(32 / modelSizeGB))),
    hardwareRequirements: {
      minMemory: `${Math.max(8, totalMemory * 0.7).toFixed(1)} GB`,
      recommendedMemory: `${Math.max(16, totalMemory * 1.2).toFixed(1)} GB`,
      gpuRecommended: modelSizeGB > 4
    }
  };
};

const generateResourceUsage = (): ResourceUsage => ({
  cpu: 40 + Math.random() * 40,
  memory: 60 + Math.random() * 30,
  gpu: {
    utilization: 70 + Math.random() * 25,
    memory: 50 + Math.random() * 40,
    temperature: 65 + Math.random() * 15,
    power: 200 + Math.random() * 100
  },
  disk: 30 + Math.random() * 20
});

export const localApi = {
  getModels: async () => {
    try {
      await fileSystemService.initializeModelsDirectory();
      const localModels = await fileSystemService.scanLocalModels();

      // Convert FileSystemModel to Model format for backward compatibility
      const models: Model[] = localModels.map(fsModel => ({
        id: fsModel.id,
        name: fsModel.name,
        format: fsModel.format,
        quantization: fsModel.quantization,
        size: fsModel.size,
        path: fsModel.path,
        tags: fsModel.tags
      }));

      return simulateDelay([...MOCK_MODELS, ...models]);
    } catch (error) {
      console.error('Error loading local models:', error);
      return simulateDelay([...MOCK_MODELS]);
    }
  },

  getDatasets: () => simulateDelay([...MOCK_DATASETS]),
  getTrainingJobs: () => simulateDelay([...MOCK_JOBS].sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime())),
  getTrainingJob: (id: string) => simulateDelay(MOCK_JOBS.find(job => job.id === id)),

  validateTrainingConfig: (config: TrainingJobConfig) => simulateDelay(validateTrainingConfig(config)),
  estimateTrainingResources: (config: TrainingJobConfig) => simulateDelay(estimateTrainingResources(config)),

  startTrainingJob: (config: TrainingJobConfig) => {
    const validation = validateTrainingConfig(config);
    const errors = validation.filter(v => v.severity === 'error');

    if (errors.length > 0) {
      throw new Error(`Configuration errors: ${errors.map(e => e.message).join(', ')}`);
    }

    const estimation = estimateTrainingResources(config);

    const newJob: TrainingJob = {
        id: `job${Date.now()}`,
        ...config,
        status: TrainingStatus.PENDING,
        progress: 0,
        createdAt: new Date(),
        logs: [`[${new Date().toLocaleString()}] Job created and queued.`],
        metrics: [],
        checkpoints: [],
        totalSteps: Math.ceil((MOCK_DATASETS.find(d => d.id === config.datasetId)?.rows || 10000) / config.batchSize * config.epochs),
        completedSteps: 0,
        currentEpoch: 0
    };

    MOCK_JOBS.push(newJob);

    // Simulate job starting after validation and setup
    setTimeout(() => {
        const job = MOCK_JOBS.find(j => j.id === newJob.id);
        if(job) {
            job.status = TrainingStatus.RUNNING;
            job.startedAt = new Date();
            job.logs.push(`[${new Date().toLocaleString()}] Starting training job...`);
            job.logs.push(`[${new Date().toLocaleString()}] Base model: ${MOCK_MODELS.find(m => m.id === config.baseModelId)?.name}`);
            job.logs.push(`[${new Date().toLocaleString()}] Dataset: ${MOCK_DATASETS.find(d => d.id === config.datasetId)?.name}`);
            job.logs.push(`[${new Date().toLocaleString()}] Estimated training time: ${estimation.estimatedTime} minutes`);
            job.logs.push(`[${new Date().toLocaleString()}] Memory requirement: ${estimation.estimatedMemory}`);

            // Start realistic training simulation
            simulateRealisticTrainingProgress(job.id, config);
        }
    }, 2000 + Math.random() * 3000);

    return simulateDelay(newJob);
  },

  cancelTrainingJob: (jobId: string) => {
    const job = MOCK_JOBS.find(j => j.id === jobId);
    if (job && job.status === TrainingStatus.RUNNING) {
      job.status = TrainingStatus.FAILED;
      job.progress = Math.max(0, job.progress - 5);
      job.completedAt = new Date();
      job.errorMessage = 'Training cancelled by user';
      job.logs.push(`[${new Date().toLocaleString()}] Training cancelled by user`);
    }
    return simulateDelay(job);
  },

  pauseTrainingJob: (jobId: string) => {
    const job = MOCK_JOBS.find(j => j.id === jobId);
    if (job && job.status === TrainingStatus.RUNNING) {
      job.status = TrainingStatus.PENDING;
      job.logs.push(`[${new Date().toLocaleString()}] Training paused`);
    }
    return simulateDelay(job);
  },

  resumeTrainingJob: (jobId: string) => {
    const job = MOCK_JOBS.find(j => j.id === jobId);
    if (job && job.status === TrainingStatus.PENDING) {
      job.status = TrainingStatus.RUNNING;
      job.logs.push(`[${new Date().toLocaleString()}] Training resumed`);
    }
    return simulateDelay(job);
  },

  // HuggingFace integration
  searchHuggingFaceModels: async (filters: ModelSearchFilters) => {
    try {
      const result = await huggingFaceService.searchModels(filters);
      return simulateDelay(result);
    } catch (error) {
      console.error('Error searching HuggingFace models:', error);
      throw error;
    }
  },

  getHuggingFaceModelInfo: async (modelId: string) => {
    try {
      const modelInfo = await huggingFaceService.getModelInfo(modelId);
      return simulateDelay(modelInfo);
    } catch (error) {
      console.error('Error getting HuggingFace model info:', error);
      throw error;
    }
  },

  getHuggingFaceModelFiles: async (modelId: string, revision?: string) => {
    try {
      const files = await huggingFaceService.getModelFiles(modelId, revision);
      return simulateDelay(files);
    } catch (error) {
      console.error('Error getting HuggingFace model files:', error);
      throw error;
    }
  },

  getPopularHuggingFaceModels: async (limit: number = 10) => {
    try {
      const models = await huggingFaceService.getPopularModels(limit);
      return simulateDelay(models);
    } catch (error) {
      console.error('Error getting popular HuggingFace models:', error);
      return simulateDelay([]);
    }
  },

  getHuggingFaceModelSuggestions: async (query: string, limit: number = 5) => {
    try {
      const suggestions = await huggingFaceService.getModelSuggestions(query, limit);
      return simulateDelay(suggestions);
    } catch (error) {
      console.error('Error getting HuggingFace model suggestions:', error);
      return simulateDelay([]);
    }
  },

  // Model management
  getLocalModels: async () => {
    try {
      await fileSystemService.initializeModelsDirectory();
      const localModels = await fileSystemService.scanLocalModels();
      return simulateDelay(localModels);
    } catch (error) {
      console.error('Error getting local models:', error);
      return simulateDelay([]);
    }
  },

  deleteLocalModel: async (modelId: string, fileName: string) => {
    try {
      await fileSystemService.deleteModel(modelId, fileName);
      return simulateDelay({ success: true });
    } catch (error) {
      console.error('Error deleting local model:', error);
      throw error;
    }
  },

  validateLocalModel: async (filePath: string) => {
    try {
      const validation = await fileSystemService.validateModel(filePath);
      return simulateDelay(validation);
    } catch (error) {
      console.error('Error validating local model:', error);
      throw error;
    }
  },

  // Download management
  downloadModel: async (modelId: string, fileName: string, options?: any) => {
    try {
      const downloadJob = await downloadService.downloadModel(modelId, fileName, options);
      return simulateDelay(downloadJob);
    } catch (error) {
      console.error('Error starting model download:', error);
      throw error;
    }
  },

  getDownloadQueue: () => {
    return simulateDelay(downloadService.getDownloadQueue());
  },

  getDownloadJob: (jobId: string) => {
    return simulateDelay(downloadService.getDownloadJob(jobId));
  },

  pauseDownload: (jobId: string) => {
    downloadService.pauseDownload(jobId);
    return simulateDelay({ success: true });
  },

  resumeDownload: async (jobId: string) => {
    try {
      await downloadService.resumeDownload(jobId);
      return simulateDelay({ success: true });
    } catch (error) {
      console.error('Error resuming download:', error);
      throw error;
    }
  },

  cancelDownload: (jobId: string) => {
    downloadService.cancelDownload(jobId);
    return simulateDelay({ success: true });
  },

  pauseAllDownloads: () => {
    downloadService.pauseAllDownloads();
    return simulateDelay({ success: true });
  },

  resumeAllDownloads: () => {
    downloadService.resumeAllDownloads();
    return simulateDelay({ success: true });
  },

  cancelAllDownloads: () => {
    downloadService.cancelAllDownloads();
    return simulateDelay({ success: true });
  },

  clearCompletedDownloads: () => {
    downloadService.clearCompletedDownloads();
    return simulateDelay({ success: true });
  },

  getDownloadStats: () => {
    return simulateDelay(downloadService.getDownloadStats());
  },

  setMaxConcurrentDownloads: (max: number) => {
    downloadService.setMaxConcurrentDownloads(max);
    return simulateDelay({ success: true });
  },

  // File system operations
  getModelsDirectory: () => {
    return simulateDelay(fileSystemService.getModelsDirectory());
  },

  getDiskSpace: async () => {
    try {
      const diskSpace = await fileSystemService.getDiskSpace();
      return simulateDelay(diskSpace);
    } catch (error) {
      console.error('Error getting disk space:', error);
      return simulateDelay({ free: 0, total: 0, used: 0 });
    }
  },

  checkModelExists: async (modelId: string, fileName: string) => {
    try {
      const exists = await fileSystemService.modelFileExists(modelId, fileName);
      return simulateDelay(exists);
    } catch (error) {
      console.error('Error checking model existence:', error);
      return simulateDelay(false);
    }
  }
};

const simulateRealisticTrainingProgress = (jobId: string, config: TrainingJobConfig) => {
    const job = MOCK_JOBS.find(j => j.id === jobId);
    if (!job) return;

    const dataset = MOCK_DATASETS.find(d => d.id === config.datasetId);
    const totalSamples = dataset?.rows || 10000;
    const stepsPerEpoch = Math.ceil(totalSamples / config.batchSize);
    const totalSteps = stepsPerEpoch * config.epochs;

    let currentStep = 0;
    let currentEpoch = 0;
    let loss = 1.2 + Math.random() * 0.3;

    // Generate the complete loss curve upfront
    const allMetrics = generateRealisticLossCurve(loss, config.epochs, stepsPerEpoch);

    const interval = setInterval(() => {
        if (job.status !== TrainingStatus.RUNNING) {
            clearInterval(interval);
            return;
        }

        currentStep++;
        const stepInEpoch = (currentStep - 1) % stepsPerEpoch;

        if (stepInEpoch === 0 && currentStep > 1) {
            currentEpoch++;
            job.currentEpoch = currentEpoch;

            // Epoch completion logs
            const epochMetric = job.metrics[job.metrics.length - 1];
            if (epochMetric) {
                job.logs.push(`[${new Date().toLocaleString()}] Epoch ${currentEpoch}/${config.epochs} completed - Loss: ${epochMetric.loss.toFixed(4)}, Val Loss: ${epochMetric.val_loss?.toFixed(4)}`);

                // Create checkpoint
                if (config.saveEvery && currentEpoch % config.saveEvery === 0) {
                    const checkpoint: TrainingCheckpoint = {
                        id: `ckpt_${job.id}_${currentEpoch}`,
                        epoch: currentEpoch,
                        step: currentStep,
                        loss: epochMetric.loss,
                        val_loss: epochMetric.val_loss,
                        modelPath: `/models/checkpoints/${job.newModelName}_epoch_${currentEpoch}`,
                        createdAt: new Date(),
                        isBest: false
                    };
                    job.checkpoints!.push(checkpoint);
                    job.logs.push(`[${new Date().toLocaleString()}] Checkpoint saved: epoch_${currentEpoch}`);
                }
            }
        }

        // Add metric
        const metric = allMetrics[currentStep - 1];
        metric.timestamp = new Date();
        job.metrics.push(metric);

        // Update progress
        job.progress = Math.round((currentStep / totalSteps) * 100);
        job.completedSteps = currentStep;

        // Update resource usage
        job.resourceUsage = generateResourceUsage();

        // Calculate estimated completion
        const elapsedMs = new Date().getTime() - job.startedAt!.getTime();
        const avgTimePerStep = elapsedMs / currentStep;
        const remainingSteps = totalSteps - currentStep;
        const etaMs = avgTimePerStep * remainingSteps;
        job.estimatedCompletion = new Date(Date.now() + etaMs);

        // Step logs (every 10% of epoch)
        if (stepInEpoch % Math.ceil(stepsPerEpoch * 0.1) === 0) {
            const stepProgress = ((stepInEpoch + 1) / stepsPerEpoch * 100).toFixed(1);
            job.logs.push(`[${new Date().toLocaleString()}] Epoch ${currentEpoch + 1}/${config.epochs} - Step ${stepInEpoch + 1}/${stepsPerEpoch} (${stepProgress}%) - Loss: ${metric.loss.toFixed(4)}`);
        }

        // Simulate random errors (5% chance per epoch)
        if (stepInEpoch === 0 && Math.random() < 0.05) {
            const errors = [
                'GPU memory fragmentation detected, optimizing...',
                'Warning: Gradient clipping applied (2.5x threshold exceeded)',
                'Info: Learning rate scheduler reduced learning rate',
                'Performance tip: Consider increasing batch size for better GPU utilization'
            ];

            const randomError = errors[Math.floor(Math.random() * errors.length)];
            job.logs.push(`[${new Date().toLocaleString()}] ${randomError}`);
        }

        // Training completion
        if (currentStep >= totalSteps) {
            job.progress = 100;
            job.status = TrainingStatus.COMPLETED;
            job.completedAt = new Date();
            job.currentEpoch = config.epochs;

            const finalMetric = job.metrics[job.metrics.length - 1];
            job.logs.push(`[${new Date().toLocaleString()}] Training completed successfully!`);
            job.logs.push(`[${new Date().toLocaleString()}] Final Loss: ${finalMetric.loss.toFixed(4)}`);
            job.logs.push(`[${new Date().toLocaleString()}] Final Val Loss: ${finalMetric.val_loss?.toFixed(4)}`);
            job.logs.push(`[${new Date().toLocaleString()}] Total training time: ${Math.round(elapsedMs / 60000)} minutes`);
            job.logs.push(`[${new Date().toLocaleString()}] Model saved to: /models/final/${job.newModelName}`);

            // Create final checkpoint
            const finalCheckpoint: TrainingCheckpoint = {
                id: `ckpt_${job.id}_final`,
                epoch: config.epochs,
                step: currentStep,
                loss: finalMetric.loss,
                val_loss: finalMetric.val_loss,
                modelPath: `/models/final/${job.newModelName}`,
                createdAt: new Date(),
                isBest: true
            };
            job.checkpoints!.push(finalCheckpoint);

            clearInterval(interval);
        }
    }, 1000 + Math.random() * 2000); // Variable interval for realism
};