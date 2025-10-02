
import React, { useState, useEffect } from 'react';
import { Model, FileSystemModel, DownloadJob } from '../types';
import { localApi } from '../services/localApi';
import Card from './ui/Card';
import Button from './ui/Button';
import Badge from './ui/Badge';
import Modal from './ui/Modal';
import Input from './ui/Input';
import ProgressBar from './ui/ProgressBar';
import HuggingFaceModelBrowser from './HuggingFaceModelBrowser';
import DownloadQueueManager from './DownloadQueueManager';
import ModelDetailsModal from './ModelDetailsModal';

const LocalModelCard: React.FC<{
  model: Model | FileSystemModel;
  onViewDetails: (model: Model | FileSystemModel) => void;
  onDelete?: (model: FileSystemModel) => void;
}> = ({ model, onViewDetails, onDelete }) => {
  const isFileSystemModel = 'metadata' in model;

  return (
    <Card className="flex flex-col justify-between">
      <div>
        <h3 className="text-lg font-bold text-primary-400">{model.name}</h3>
        <p className="text-sm text-gray-400 mt-1 break-all">{model.path}</p>
        {isFileSystemModel && (
          <p className="text-xs text-gray-500 mt-1">by {model.author}</p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge color="blue">{model.format}</Badge>
          <Badge color="purple">{model.quantization}</Badge>
          <Badge color="gray">{model.size}</Badge>
          {model.tags.map(tag => <Badge color="green" key={tag} size="sm">{tag}</Badge>)}
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-2">
        <Button variant="secondary" size="sm" onClick={() => onViewDetails(model)}>
          Details
        </Button>
        {isFileSystemModel && onDelete && (
          <Button variant="danger" size="sm" onClick={() => onDelete(model as FileSystemModel)}>
            Delete
          </Button>
        )}
      </div>
    </Card>
  );
};

const ModelManager: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'local' | 'huggingface'>('local');
  const [localModels, setLocalModels] = useState<(Model | FileSystemModel)[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<Model | FileSystemModel | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDownloadQueueOpen, setIsDownloadQueueOpen] = useState(false);
  const [downloadStats, setDownloadStats] = useState<any>(null);

  useEffect(() => {
    loadModels();
    loadDownloadStats();
  }, []);

  const loadModels = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const models = await localApi.getModels();
      setLocalModels(models);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load models');
    } finally {
      setIsLoading(false);
    }
  };

  const loadDownloadStats = async () => {
    try {
      const stats = await localApi.getDownloadStats();
      setDownloadStats(stats);
    } catch (err) {
      console.error('Error loading download stats:', err);
    }
  };

  const handleViewDetails = (model: Model | FileSystemModel) => {
    setSelectedModel(model);
    setIsDetailsModalOpen(true);
  };

  const handleDeleteModel = async (model: FileSystemModel) => {
    if (!window.confirm(`Are you sure you want to delete "${model.name}"?`)) {
      return;
    }

    try {
      const [author, ...nameParts] = model.modelId.split('/');
      const fileName = nameParts.join('/');
      await localApi.deleteLocalModel(author, fileName);
      await loadModels(); // Refresh the models list
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete model');
    }
  };

  const handleImport = () => {
    // This would trigger a file dialog in a real app
    alert("Imagine a file dialog opening to select a model directory.");
  };

  const handleDownloadStart = (job: DownloadJob) => {
    // Show notification or update UI
    console.log('Download started:', job);
    loadDownloadStats();
  };

  const refreshModels = () => {
    loadModels();
  };

  if (isLoading && localModels.length === 0) {
    return <div className="text-center p-8">Loading models...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Model Management</h2>
        <div className="flex items-center gap-2">
          {downloadStats && (downloadStats.downloading > 0 || downloadStats.queued > 0) && (
            <Button
              variant="secondary"
              onClick={() => setIsDownloadQueueOpen(true)}
              className="relative"
            >
              Downloads
              {(downloadStats.downloading + downloadStats.queued) > 0 && (
                <span className="absolute -top-2 -right-2 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {downloadStats.downloading + downloadStats.queued}
                </span>
              )}
            </Button>
          )}
          <Button variant="secondary" onClick={refreshModels}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-700">
        <nav className="flex space-x-8">
          <button
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'local'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-gray-400 hover:text-gray-300'
            }`}
            onClick={() => setActiveTab('local')}
          >
            Local Models ({localModels.length})
          </button>
          <button
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'huggingface'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-gray-400 hover:text-gray-300'
            }`}
            onClick={() => setActiveTab('huggingface')}
          >
            Hugging Face Hub
          </button>
        </nav>
      </div>

      {/* Error Message */}
      {error && (
        <Card className="border-red-600 bg-red-900/20">
          <p className="text-red-400">{error}</p>
        </Card>
      )}

      {/* Tab Content */}
      {activeTab === 'local' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Local Models</h3>
            <Button onClick={handleImport}>Import Local Model</Button>
          </div>

          {localModels.length === 0 ? (
            <Card className="text-center py-8">
              <p className="text-gray-400 mb-4">No local models found</p>
              <Button onClick={() => setActiveTab('huggingface')}>
                Browse Hugging Face Models
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {localModels.map(model => (
                <LocalModelCard
                  key={model.id}
                  model={model}
                  onViewDetails={handleViewDetails}
                  onDelete={'metadata' in model ? handleDeleteModel : undefined}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'huggingface' && (
        <HuggingFaceModelBrowser onDownloadStart={handleDownloadStart} />
      )}

      {/* Model Details Modal */}
      <ModelDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        model={selectedModel}
      />

      {/* Download Queue Modal */}
      <DownloadQueueManager
        isOpen={isDownloadQueueOpen}
        onClose={() => setIsDownloadQueueOpen(false)}
      />
    </div>
  );
};

export default ModelManager;
