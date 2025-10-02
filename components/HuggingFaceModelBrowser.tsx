import React, { useState, useEffect, useCallback } from 'react';
import { HuggingFaceModel, HuggingFaceFile, ModelSearchFilters, DownloadJob } from '../types';
import { localApi } from '../services/localApi';
import Card from './ui/Card';
import Button from './ui/Button';
import Badge from './ui/Badge';
import Input from './ui/Input';
import Modal from './ui/Modal';
import ProgressBar from './ui/ProgressBar';

interface HuggingFaceModelBrowserProps {
  onDownloadStart?: (job: DownloadJob) => void;
}

const ModelCard: React.FC<{
  model: HuggingFaceModel;
  onViewDetails: (model: HuggingFaceModel) => void;
  onDownload: (model: HuggingFaceModel) => void;
  isDownloading?: boolean;
}> = ({ model, onViewDetails, onDownload, isDownloading }) => {
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown size';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const getPrimaryFile = () => {
    // Try to find the main model file
    const ggufFile = model.siblings.find(f => f.rfilename.toLowerCase().endsWith('.gguf'));
    const safetensorsFile = model.siblings.find(f => f.rfilename.toLowerCase().endsWith('.safetensors'));
    const binFile = model.siblings.find(f => f.rfilename.toLowerCase().endsWith('.bin'));

    return ggufFile || safetensorsFile || binFile || model.siblings[0];
  };

  const primaryFile = getPrimaryFile();

  return (
    <Card className="flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-lg font-bold text-primary-400 flex-1 mr-2">{model.modelId}</h3>
          {model.private && (
            <Badge color="yellow" size="sm">Private</Badge>
          )}
        </div>

        <p className="text-sm text-gray-400 mb-3">by {model.author}</p>

        <div className="flex flex-wrap gap-2 mb-3">
          {model.pipeline_tag && (
            <Badge color="blue">{model.pipeline_tag}</Badge>
          )}
          {model.library_name && (
            <Badge color="purple">{model.library_name}</Badge>
          )}
          {model.tags.slice(0, 3).map(tag => (
            <Badge color="green" key={tag} size="sm">{tag}</Badge>
          ))}
          {model.tags.length > 3 && (
            <Badge color="gray" size="sm">+{model.tags.length - 3}</Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 text-sm text-gray-300 mb-3">
          <div className="flex items-center gap-1">
            <span className="text-gray-500">Downloads:</span>
            <span>{model.downloads.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-gray-500">Likes:</span>
            <span>{model.likes.toLocaleString()}</span>
          </div>
          {primaryFile && (
            <div className="flex items-center gap-1 col-span-2">
              <span className="text-gray-500">Size:</span>
              <span>{formatFileSize(primaryFile.lfs?.size || primaryFile.size)}</span>
            </div>
          )}
          <div className="flex items-center gap-1 col-span-2">
            <span className="text-gray-500">Updated:</span>
            <span>{new Date(model.lastModified).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center mt-4">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onViewDetails(model)}
        >
          Details
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => onDownload(model)}
          disabled={isDownloading || !primaryFile}
        >
          {isDownloading ? 'Downloading...' : 'Download'}
        </Button>
      </div>
    </Card>
  );
};

const HuggingFaceModelBrowser: React.FC<HuggingFaceModelBrowserProps> = ({ onDownloadStart }) => {
  const [models, setModels] = useState<HuggingFaceModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModel, setSelectedModel] = useState<HuggingFaceModel | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [modelFiles, setModelFiles] = useState<HuggingFaceFile[]>([]);
  const [downloadingModels, setDownloadingModels] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalResults, setTotalResults] = useState(0);

  // Search filters
  const [filters, setFilters] = useState<ModelSearchFilters>({
    sort: 'downloads',
    order: 'desc',
    limit: 20
  });

  const loadModels = useCallback(async (resetPage = false) => {
    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      const currentPage = resetPage ? 1 : page;
      const searchFilters: ModelSearchFilters = {
        ...filters,
        query: searchQuery.trim() || undefined,
        limit: filters.limit || 20
      };

      const result = await localApi.searchHuggingFaceModels(searchFilters);

      if (resetPage) {
        setModels(result.models);
        setPage(1);
      } else {
        setModels(prev => [...prev, ...result.models]);
      }

      setTotalResults(result.total);
      setHasMore(result.models.length === (filters.limit || 20));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load models');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, filters, page, loading]);

  const loadPopularModels = useCallback(async () => {
    try {
      const popularModels = await localApi.getPopularHuggingFaceModels(10);
      setModels(popularModels);
      setTotalResults(popularModels.length);
      setHasMore(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load popular models');
    }
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      const timeoutId = setTimeout(() => {
        loadModels(true);
      }, 500);
      return () => clearTimeout(timeoutId);
    } else {
      loadPopularModels();
    }
  }, [searchQuery, loadPopularModels]);

  const handleSearch = () => {
    loadModels(true);
  };

  const handleLoadMore = () => {
    setPage(prev => prev + 1);
    loadModels(false);
  };

  const handleViewDetails = async (model: HuggingFaceModel) => {
    setSelectedModel(model);
    setIsDetailsModalOpen(true);

    try {
      const files = await localApi.getHuggingFaceModelFiles(model.modelId);
      setModelFiles(files);
    } catch (err) {
      console.error('Error loading model files:', err);
      setModelFiles([]);
    }
  };

  const handleDownload = async (model: HuggingFaceModel) => {
    // Find the best file to download
    const ggufFile = model.siblings.find(f => f.rfilename.toLowerCase().endsWith('.gguf'));
    const safetensorsFile = model.siblings.find(f => f.rfilename.toLowerCase().endsWith('.safetensors'));
    const binFile = model.siblings.find(f => f.rfilename.toLowerCase().endsWith('.bin'));
    const fileToDownload = ggufFile || safetensorsFile || binFile || model.siblings[0];

    if (!fileToDownload) {
      alert('No downloadable files found for this model');
      return;
    }

    try {
      setDownloadingModels(prev => new Set(prev).add(model.modelId));

      const downloadJob = await localApi.downloadModel(
        model.modelId,
        fileToDownload.rfilename,
        {
          onProgress: (job) => {
            if (job.status === 'completed' || job.status === 'failed') {
              setDownloadingModels(prev => {
                const newSet = new Set(prev);
                newSet.delete(model.modelId);
                return newSet;
              });
            }
          }
        }
      );

      onDownloadStart?.(downloadJob);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to start download');
      setDownloadingModels(prev => {
        const newSet = new Set(prev);
        newSet.delete(model.modelId);
        return newSet;
      });
    }
  };

  const handleFilterChange = (key: keyof ModelSearchFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const popularTags = [
    'text-generation', 'chat', 'instruct', 'gguf', 'safetensors',
    'transformers', 'pytorch', 'quantization', 'llama', 'mistral'
  ];

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <Card>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Search models (e.g., 'llama 3 8b', 'mistral instruct')"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1"
            />
            <Button onClick={handleSearch} disabled={loading}>
              Search
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={filters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value)}
              className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm"
            >
              <option value="downloads">Most Downloaded</option>
              <option value="likes">Most Liked</option>
              <option value="created">Recently Created</option>
              <option value="modified">Recently Updated</option>
            </select>

            <select
              value={filters.order}
              onChange={(e) => handleFilterChange('order', e.target.value)}
              className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm"
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>

            <select
              value={filters.limit}
              onChange={(e) => handleFilterChange('limit', parseInt(e.target.value))}
              className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm"
            >
              <option value={10}>10 results</option>
              <option value={20}>20 results</option>
              <option value={50}>50 results</option>
            </select>
          </div>

          {/* Popular Tags */}
          <div className="flex flex-wrap gap-2">
            <span className="text-sm text-gray-400 self-center">Popular tags:</span>
            {popularTags.map(tag => (
              <Badge
                key={tag}
                color={filters.tags?.includes(tag) ? "blue" : "gray"}
                className="cursor-pointer hover:bg-blue-600"
                onClick={() => {
                  const currentTags = filters.tags || [];
                  const newTags = currentTags.includes(tag)
                    ? currentTags.filter(t => t !== tag)
                    : [...currentTags, tag];
                  handleFilterChange('tags', newTags);
                }}
              >
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      </Card>

      {/* Results Summary */}
      {totalResults > 0 && (
        <div className="text-sm text-gray-400">
          Found {totalResults.toLocaleString()} models
          {searchQuery && ` for "${searchQuery}"`}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <Card className="border-red-600 bg-red-900/20">
          <p className="text-red-400">{error}</p>
        </Card>
      )}

      {/* Loading State */}
      {loading && models.length === 0 && (
        <div className="text-center py-8">
          <div className="text-gray-400">Loading models...</div>
        </div>
      )}

      {/* Models Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {models.map(model => (
          <ModelCard
            key={model.modelId}
            model={model}
            onViewDetails={handleViewDetails}
            onDownload={handleDownload}
            isDownloading={downloadingModels.has(model.modelId)}
          />
        ))}
      </div>

      {/* Load More Button */}
      {hasMore && !loading && (
        <div className="text-center">
          <Button variant="secondary" onClick={handleLoadMore}>
            Load More Models
          </Button>
        </div>
      )}

      {/* No Results */}
      {!loading && models.length === 0 && !error && (
        <div className="text-center py-8">
          <p className="text-gray-400">
            {searchQuery ? 'No models found matching your search.' : 'No popular models available.'}
          </p>
        </div>
      )}

      {/* Model Details Modal */}
      <Modal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        title={`Model Details: ${selectedModel?.modelId}`}
        size="large"
      >
        {selectedModel && (
          <div className="space-y-6">
            {/* Model Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold mb-2">Information</h4>
                <div className="space-y-1 text-sm">
                  <div><span className="text-gray-400">Author:</span> {selectedModel.author}</div>
                  <div><span className="text-gray-400">Created:</span> {new Date(selectedModel.createdAt).toLocaleDateString()}</div>
                  <div><span className="text-gray-400">Modified:</span> {new Date(selectedModel.lastModified).toLocaleDateString()}</div>
                  <div><span className="text-gray-400">Downloads:</span> {selectedModel.downloads.toLocaleString()}</div>
                  <div><span className="text-gray-400">Likes:</span> {selectedModel.likes.toLocaleString()}</div>
                  {selectedModel.pipeline_tag && (
                    <div><span className="text-gray-400">Pipeline:</span> {selectedModel.pipeline_tag}</div>
                  )}
                  {selectedModel.library_name && (
                    <div><span className="text-gray-400">Library:</span> {selectedModel.library_name}</div>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Tags</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedModel.tags.map(tag => (
                    <Badge key={tag} color="green" size="sm">{tag}</Badge>
                  ))}
                </div>
              </div>
            </div>

            {/* Model Files */}
            <div>
              <h4 className="font-semibold mb-2">Files ({modelFiles.length})</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {modelFiles.map(file => (
                  <div key={file.rfilename} className="flex justify-between items-center p-2 bg-gray-800 rounded">
                    <span className="text-sm font-mono">{file.rfilename}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">
                        {file.lfs ? 'LFS' : 'Regular'} • {(file.lfs?.size || file.size || 0).toLocaleString()} bytes
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleDownload(selectedModel)}
                        disabled={downloadingModels.has(selectedModel.modelId)}
                      >
                        Download
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setIsDetailsModalOpen(false)}>
                Close
              </Button>
              <Button
                onClick={() => handleDownload(selectedModel)}
                disabled={downloadingModels.has(selectedModel.modelId)}
              >
                {downloadingModels.has(selectedModel.modelId) ? 'Downloading...' : 'Download Model'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default HuggingFaceModelBrowser;