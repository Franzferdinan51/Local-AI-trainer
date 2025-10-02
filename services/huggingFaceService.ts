import axios from 'axios';
import {
  HuggingFaceModel,
  HuggingFaceFile,
  ModelSearchFilters,
  ModelSearchResult
} from '../types';

const HF_API_BASE = 'https://huggingface.co/api';

export class HuggingFaceService {
  private static instance: HuggingFaceService;

  static getInstance(): HuggingFaceService {
    if (!HuggingFaceService.instance) {
      HuggingFaceService.instance = new HuggingFaceService();
    }
    return HuggingFaceService.instance;
  }

  /**
   * Search for models on Hugging Face Hub
   */
  async searchModels(filters: ModelSearchFilters = {}): Promise<ModelSearchResult> {
    try {
      const params = new URLSearchParams();

      if (filters.query) params.append('search', filters.query);
      if (filters.author) params.append('author', filters.author);
      if (filters.library) params.append('library', filters.library);
      if (filters.pipeline_tag) params.append('pipeline_tag', filters.pipeline_tag);
      if (filters.tags?.length) params.append('tags', filters.tags.join(','));
      if (filters.sort) params.append('sort', filters.sort);
      if (filters.order) params.append('direction', filters.order);
      if (filters.limit) params.append('limit', filters.limit.toString());

      const response = await axios.get(`${HF_API_BASE}/models?${params.toString()}`);

      return {
        models: response.data,
        total: response.data.length,
        page: 1,
        pageSize: filters.limit || 20
      };
    } catch (error) {
      console.error('Error searching models:', error);
      throw new Error(`Failed to search models: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get detailed information about a specific model
   */
  async getModelInfo(modelId: string): Promise<HuggingFaceModel> {
    try {
      const response = await axios.get(`${HF_API_BASE}/models/${modelId}`);
      return response.data;
    } catch (error) {
      console.error(`Error getting model info for ${modelId}:`, error);
      throw new Error(`Failed to get model info: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get list of files for a specific model
   */
  async getModelFiles(modelId: string, revision?: string): Promise<HuggingFaceFile[]> {
    try {
      const url = revision
        ? `${HF_API_BASE}/models/${modelId}/tree/${revision}`
        : `${HF_API_BASE}/models/${modelId}/tree/main`;

      const response = await axios.get(url);
      return response.data;
    } catch (error) {
      console.error(`Error getting model files for ${modelId}:`, error);
      throw new Error(`Failed to get model files: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get download URL for a specific file
   */
  getDownloadUrl(modelId: string, fileName: string, revision?: string): string {
    const baseUrl = 'https://huggingface.co';
    const rev = revision || 'main';
    return `${baseUrl}/${modelId}/resolve/${rev}/${fileName}`;
  }

  /**
   * Check if a file exists in a model repository
   */
  async checkFileExists(modelId: string, fileName: string, revision?: string): Promise<boolean> {
    try {
      const url = this.getDownloadUrl(modelId, fileName, revision);
      const response = await axios.head(url);
      return response.status === 200;
    } catch {
      return false;
    }
  }

  /**
   * Get file metadata including size and download information
   */
  async getFileMetadata(modelId: string, fileName: string, revision?: string): Promise<{
    size: number;
    sha256?: string;
    isLfs: boolean;
  }> {
    try {
      const files = await this.getModelFiles(modelId, revision);
      const file = files.find(f => f.rfilename === fileName);

      if (!file) {
        throw new Error(`File ${fileName} not found in model ${modelId}`);
      }

      return {
        size: file.lfs?.size || file.size || 0,
        sha256: file.lfs?.sha256,
        isLfs: !!file.lfs
      };
    } catch (error) {
      console.error(`Error getting file metadata for ${modelId}/${fileName}:`, error);
      throw new Error(`Failed to get file metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get model README content
   */
  async getModelReadme(modelId: string, revision?: string): Promise<string> {
    try {
      const rev = revision || 'main';
      const url = `${HF_API_BASE}/models/${modelId}/resolve/${rev}/README.md`;
      const response = await axios.get(url);
      return response.data;
    } catch (error) {
      console.error(`Error getting model README for ${modelId}:`, error);
      // Return empty string if README doesn't exist
      return '';
    }
  }

  /**
   * Get available model revisions (branches/tags)
   */
  async getModelRevisions(modelId: string): Promise<Array<{
    id: string;
    name: string;
    createdAt: string;
  }>> {
    try {
      const response = await axios.get(`${HF_API_BASE}/models/${modelId}/revision/main`);
      // This is a simplified approach - in a real implementation you might need a different endpoint
      return [{
        id: 'main',
        name: 'main',
        createdAt: new Date().toISOString()
      }];
    } catch (error) {
      console.error(`Error getting model revisions for ${modelId}:`, error);
      return [{
        id: 'main',
        name: 'main',
        createdAt: new Date().toISOString()
      }];
    }
  }

  /**
   * Suggest popular models for browsing
   */
  async getPopularModels(limit: number = 10): Promise<HuggingFaceModel[]> {
    try {
      const result = await this.searchModels({
        sort: 'downloads',
        order: 'desc',
        limit
      });
      return result.models;
    } catch (error) {
      console.error('Error getting popular models:', error);
      return [];
    }
  }

  /**
   * Suggest models by tag
   */
  async getModelsByTag(tag: string, limit: number = 10): Promise<HuggingFaceModel[]> {
    try {
      const result = await this.searchModels({
        tags: [tag],
        sort: 'downloads',
        order: 'desc',
        limit
      });
      return result.models;
    } catch (error) {
      console.error(`Error getting models by tag ${tag}:`, error);
      return [];
    }
  }

  /**
   * Get model suggestions based on query
   */
  async getModelSuggestions(query: string, limit: number = 5): Promise<HuggingFaceModel[]> {
    try {
      const result = await this.searchModels({
        query,
        limit
      });
      return result.models;
    } catch (error) {
      console.error(`Error getting model suggestions for ${query}:`, error);
      return [];
    }
  }

  /**
   * Validate model ID format
   */
  validateModelId(modelId: string): boolean {
    // Basic validation for HuggingFace model ID format
    const pattern = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;
    return pattern.test(modelId);
  }

  /**
   * Extract author and model name from model ID
   */
  parseModelId(modelId: string): { author: string; modelName: string } {
    const parts = modelId.split('/');
    if (parts.length !== 2) {
      throw new Error(`Invalid model ID format: ${modelId}. Expected format: author/model-name`);
    }
    return {
      author: parts[0],
      modelName: parts[1]
    };
  }

  /**
   * Format file size in human readable format
   */
  formatFileSize(bytes: number): string {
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
   * Detect model format from file name and tags
   */
  detectModelFormat(fileName: string, tags: string[]): 'GGUF' | 'Safetensors' | 'PyTorch' | 'Transformers' | 'Other' {
    const lowerFileName = fileName.toLowerCase();
    const lowerTags = tags.map(tag => tag.toLowerCase());

    if (lowerFileName.endsWith('.gguf') || lowerFileName.includes('gguf')) {
      return 'GGUF';
    }
    if (lowerFileName.endsWith('.safetensors') || lowerTags.includes('safetensors')) {
      return 'Safetensors';
    }
    if (lowerFileName.endsWith('.bin') || lowerFileName.endsWith('.pth') || lowerTags.includes('pytorch')) {
      return 'PyTorch';
    }
    if (lowerTags.includes('transformers') || lowerFileName.includes('transformers')) {
      return 'Transformers';
    }

    return 'Other';
  }

  /**
   * Detect quantization from file name
   */
  detectQuantization(fileName: string): string {
    const lowerFileName = fileName.toLowerCase();

    // GGUF quantization patterns
    if (lowerFileName.includes('q2_k')) return 'Q2_K';
    if (lowerFileName.includes('q3_k')) return 'Q3_K';
    if (lowerFileName.includes('q3_k_m')) return 'Q3_K_M';
    if (lowerFileName.includes('q3_k_s')) return 'Q3_K_S';
    if (lowerFileName.includes('q4_0')) return 'Q4_0';
    if (lowerFileName.includes('q4_1')) return 'Q4_1';
    if (lowerFileName.includes('q4_k')) return 'Q4_K';
    if (lowerFileName.includes('q4_k_m')) return 'Q4_K_M';
    if (lowerFileName.includes('q4_k_s')) return 'Q4_K_S';
    if (lowerFileName.includes('q5_0')) return 'Q5_0';
    if (lowerFileName.includes('q5_1')) return 'Q5_1';
    if (lowerFileName.includes('q5_k')) return 'Q5_K';
    if (lowerFileName.includes('q5_k_m')) return 'Q5_K_M';
    if (lowerFileName.includes('q5_k_s')) return 'Q5_K_S';
    if (lowerFileName.includes('q6_k')) return 'Q6_K';
    if (lowerFileName.includes('q8_0')) return 'Q8_0';
    if (lowerFileName.includes('f16') || lowerFileName.includes('fp16')) return 'FP16';
    if (lowerFileName.includes('f32') || lowerFileName.includes('fp32')) return 'FP32';

    return 'Unknown';
  }
}

export const huggingFaceService = HuggingFaceService.getInstance();