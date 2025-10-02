import { promises as fs } from 'fs';
import { join, basename, dirname, extname, parse } from 'path';
import {
  FileSystemModel,
  ModelFormat,
  Quantization,
  ModelValidationResult,
  ModelValidationError
} from '../types';

export class FileSystemService {
  private static instance: FileSystemService;
  private readonly MODELS_DIR = 'models';

  static getInstance(): FileSystemService {
    if (!FileSystemService.instance) {
      FileSystemService.instance = new FileSystemService();
    }
    return FileSystemService.instance;
  }

  /**
   * Initialize the models directory structure
   */
  async initializeModelsDirectory(): Promise<void> {
    try {
      await fs.access(this.MODELS_DIR);
    } catch {
      // Directory doesn't exist, create it
      await fs.mkdir(this.MODELS_DIR, { recursive: true });
    }
  }

  /**
   * Get the models directory path
   */
  getModelsDirectory(): string {
    return this.MODELS_DIR;
  }

  /**
   * Create a model directory structure based on the model ID
   * Format: models/author/model-name/
   */
  async createModelDirectory(modelId: string): Promise<string> {
    const [author, ...nameParts] = modelId.split('/');
    if (nameParts.length === 0) {
      throw new Error(`Invalid model ID format: ${modelId}`);
    }

    const modelName = nameParts.join('/');
    const modelDir = join(this.MODELS_DIR, author, modelName);

    try {
      await fs.mkdir(modelDir, { recursive: true });
      return modelDir;
    } catch (error) {
      console.error(`Error creating model directory ${modelDir}:`, error);
      throw new Error(`Failed to create model directory: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get the local path for a model file
   */
  getModelLocalPath(modelId: string, fileName: string): string {
    const [author, ...nameParts] = modelId.split('/');
    const modelName = nameParts.join('/');
    return join(this.MODELS_DIR, author, modelName, fileName);
  }

  /**
   * Check if a model file exists locally
   */
  async modelFileExists(modelId: string, fileName: string): Promise<boolean> {
    const filePath = this.getModelLocalPath(modelId, fileName);
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get file stats
   */
  async getFileStats(filePath: string): Promise<{
    size: number;
    modified: Date;
    created: Date;
  }> {
    try {
      const stats = await fs.stat(filePath);
      return {
        size: stats.size,
        modified: stats.mtime,
        created: stats.birthtime
      };
    } catch (error) {
      throw new Error(`Failed to get file stats: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Scan for local models and return their metadata
   */
  async scanLocalModels(): Promise<FileSystemModel[]> {
    const models: FileSystemModel[] = [];

    try {
      await this.initializeModelsDirectory();
      const authorDirs = await fs.readdir(this.MODELS_DIR, { withFileTypes: true });

      for (const authorDir of authorDirs) {
        if (!authorDir.isDirectory()) continue;

        const authorPath = join(this.MODELS_DIR, authorDir.name);
        const modelDirs = await fs.readdir(authorPath, { withFileTypes: true });

        for (const modelDir of modelDirs) {
          if (!modelDir.isDirectory()) continue;

          const modelPath = join(authorPath, modelDir.name);
          const modelId = `${authorDir.name}/${modelDir.name}`;
          const modelInfo = await this.analyzeModelDirectory(modelPath, modelId);

          if (modelInfo) {
            models.push(modelInfo);
          }
        }
      }
    } catch (error) {
      console.error('Error scanning local models:', error);
    }

    return models;
  }

  /**
   * Analyze a model directory and extract metadata
   */
  private async analyzeModelDirectory(modelPath: string, modelId: string): Promise<FileSystemModel | null> {
    try {
      const files = await fs.readdir(modelPath, { withFileTypes: true });
      const modelFiles = files.filter(file => !file.isDirectory());

      if (modelFiles.length === 0) return null;

      // Find the main model file
      const mainFile = this.findMainModelFile(modelFiles.map(f => f.name));
      if (!mainFile) return null;

      const filePath = join(modelPath, mainFile);
      const stats = await this.getFileStats(filePath);
      const validation = await this.validateModel(filePath);

      return {
        id: this.generateModelId(modelId, mainFile),
        name: this.extractModelName(modelId, mainFile),
        path: filePath,
        format: validation.detectedFormat || ModelFormat.OTHER,
        quantization: validation.detectedQuantization || Quantization.NONE,
        size: this.formatFileSize(stats.size),
        sizeBytes: stats.size,
        tags: this.extractTags(modelId, mainFile),
        author: modelId.split('/')[0],
        modelId: modelId,
        createdAt: stats.created,
        lastModified: stats.modified,
        metadata: {
          fileName: mainFile,
          validationErrors: validation.errors,
          validationWarnings: validation.warnings,
          isValid: validation.isValid
        }
      };
    } catch (error) {
      console.error(`Error analyzing model directory ${modelPath}:`, error);
      return null;
    }
  }

  /**
   * Find the main model file from a list of files
   */
  private findMainModelFile(files: string[]): string | null {
    // Priority order for main model files
    const priority = [
      /\.gguf$/i,
      /\.safetensors$/i,
      /model.*\.bin$/i,
      /pytorch_model.*\.bin$/i,
      /model.*\.pth$/i,
      /model.*\.pt$/i,
      /config\.json$/i
    ];

    for (const pattern of priority) {
      const match = files.find(file => pattern.test(file));
      if (match) return match;
    }

    // If no priority matches, return the largest file
    return files[0] || null;
  }

  /**
   * Extract a user-friendly model name
   */
  private extractModelName(modelId: string, fileName: string): string {
    const baseName = parse(fileName).name;

    // Clean up common patterns
    const cleaned = baseName
      .replace(/\.(gguf|safetensors|bin|pth|pt)$/i, '')
      .replace(/[-_](q[0-9]+_[a-z0-9]+|fp16|fp32|16bit|32bit)$/i, '')
      .replace(/[-_](ggml|gguf)/gi, '')
      .replace(/[-_]+/g, ' ')
      .trim();

    return cleaned || modelId.split('/')[1];
  }

  /**
   * Extract tags from model ID and filename
   */
  private extractTags(modelId: string, fileName: string): string[] {
    const tags: string[] = [];
    const lowerFileName = fileName.toLowerCase();

    // Add author tag
    tags.push(modelId.split('/')[0]);

    // Extract quantization tags
    if (lowerFileName.includes('q4_k_m')) tags.push('Q4_K_M');
    if (lowerFileName.includes('q5_k_m')) tags.push('Q5_K_M');
    if (lowerFileName.includes('q8_0')) tags.push('Q8_0');
    if (lowerFileName.includes('fp16')) tags.push('FP16');
    if (lowerFileName.includes('fp32')) tags.push('FP32');

    // Extract format tags
    if (lowerFileName.includes('gguf')) tags.push('GGUF');
    if (lowerFileName.includes('safetensors')) tags.push('Safetensors');
    if (lowerFileName.includes('instruct')) tags.push('instruct');
    if (lowerFileName.includes('chat')) tags.push('chat');
    if (lowerFileName.includes('base')) tags.push('base');

    // Extract size from model name
    const sizeMatch = modelId.match(/(\d+[.\d]*)[bB]/);
    if (sizeMatch) {
      tags.push(`${sizeMatch[1]}B`);
    }

    return tags;
  }

  /**
   * Validate a model file and extract metadata
   */
  async validateModel(filePath: string): Promise<ModelValidationResult> {
    const errors: ModelValidationError[] = [];
    const warnings: ModelValidationError[] = [];
    let detectedFormat: ModelFormat | undefined;
    let detectedQuantization: Quantization | undefined;

    try {
      const stats = await this.getFileStats(filePath);
      const fileName = basename(filePath);

      // Check if file is too small (likely corrupted)
      if (stats.size < 1024 * 1024) { // Less than 1MB
        warnings.push({
          field: 'size',
          message: 'Model file is very small, might be corrupted or incomplete',
          severity: 'warning'
        });
      }

      // Detect format
      detectedFormat = this.detectModelFormat(fileName);

      // Detect quantization
      detectedQuantization = this.detectQuantization(fileName);

      // Format-specific validations
      if (detectedFormat === ModelFormat.GGUF) {
        if (!fileName.toLowerCase().endsWith('.gguf')) {
          errors.push({
            field: 'format',
            message: 'GGUF format detected but file does not have .gguf extension',
            severity: 'error'
          });
        }
      }

      if (detectedFormat === ModelFormat.SAFETENSORS) {
        if (!fileName.toLowerCase().endsWith('.safetensors')) {
          warnings.push({
            field: 'format',
            message: 'Safetensors format detected but file extension might be incorrect',
            severity: 'warning'
          });
        }
      }

    } catch (error) {
      errors.push({
        field: 'file',
        message: `Failed to analyze model file: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'error'
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      detectedFormat,
      detectedQuantization,
      modelSize: errors.length === 0 ? (await this.getFileStats(filePath)).size : undefined
    };
  }

  /**
   * Detect model format from filename
   */
  private detectModelFormat(fileName: string): ModelFormat {
    const lowerFileName = fileName.toLowerCase();

    if (lowerFileName.endsWith('.gguf')) return ModelFormat.GGUF;
    if (lowerFileName.endsWith('.safetensors')) return ModelFormat.SAFETENSORS;
    if (lowerFileName.endsWith('.bin') && lowerFileName.includes('pytorch')) return ModelFormat.PYTORCH;
    if (lowerFileName.includes('config.json')) return ModelFormat.TRANSFORMERS;
    if (lowerFileName.endsWith('.bin')) return ModelFormat.PYTORCH;

    return ModelFormat.OTHER;
  }

  /**
   * Detect quantization from filename
   */
  private detectQuantization(fileName: string): Quantization {
    const lowerFileName = fileName.toLowerCase();

    if (lowerFileName.includes('q4_k_m')) return Quantization.Q4_K_M;
    if (lowerFileName.includes('q5_k_m')) return Quantization.Q5_K_M;
    if (lowerFileName.includes('q8_0')) return Quantization.Q8_0;
    if (lowerFileName.includes('fp16') || lowerFileName.includes('f16')) return Quantization.FP16;
    if (lowerFileName.includes('fp32') || lowerFileName.includes('f32')) return Quantization.FP32;

    return Quantization.NONE;
  }

  /**
   * Generate a unique model ID
   */
  private generateModelId(modelId: string, fileName: string): string {
    const baseId = `${modelId}/${fileName}`;
    // Replace characters that might cause issues
    return baseId.replace(/[^a-zA-Z0-9_/-]/g, '_');
  }

  /**
   * Format file size in human readable format
   */
  private formatFileSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`;
  }

  /**
   * Delete a model file and its directory if empty
   */
  async deleteModel(modelId: string, fileName: string): Promise<void> {
    try {
      const filePath = this.getModelLocalPath(modelId, fileName);
      await fs.unlink(filePath);

      // Try to remove empty directories
      const modelDir = dirname(filePath);
      try {
        await fs.rmdir(modelDir);
      } catch {
        // Directory not empty, that's okay
      }

      // Try to remove author directory if empty
      const authorDir = dirname(modelDir);
      try {
        await fs.rmdir(authorDir);
      } catch {
        // Directory not empty, that's okay
      }
    } catch (error) {
      console.error(`Error deleting model ${modelId}/${fileName}:`, error);
      throw new Error(`Failed to delete model: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Move/rename a model file
   */
  async moveModel(oldModelId: string, oldFileName: string, newModelId: string, newFileName: string): Promise<void> {
    try {
      const oldPath = this.getModelLocalPath(oldModelId, oldFileName);
      const newPath = this.getModelLocalPath(newModelId, newFileName);

      // Ensure the target directory exists
      const newDir = dirname(newPath);
      await fs.mkdir(newDir, { recursive: true });

      await fs.rename(oldPath, newPath);

      // Clean up empty old directories
      const oldDir = dirname(oldPath);
      try {
        await fs.rmdir(oldDir);
      } catch {
        // Directory not empty, that's okay
      }
    } catch (error) {
      console.error(`Error moving model from ${oldModelId}/${oldFileName} to ${newModelId}/${newFileName}:`, error);
      throw new Error(`Failed to move model: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get available disk space for the models directory
   */
  async getDiskSpace(): Promise<{
    free: number;
    total: number;
    used: number;
  }> {
    // This is a simplified implementation
    // In a real app, you'd use appropriate system calls
    return {
      free: 100 * 1024 * 1024 * 1024, // 100GB
      total: 500 * 1024 * 1024 * 1024, // 500GB
      used: 400 * 1024 * 1024 * 1024   // 400GB
    };
  }
}

export const fileSystemService = FileSystemService.getInstance();