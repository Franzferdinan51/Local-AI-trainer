import React, { useState, useEffect } from 'react';
import { Model, FileSystemModel, ModelValidationResult } from '../types';
import { localApi } from '../services/localApi';
import Modal from './ui/Modal';
import Badge from './ui/Badge';
import Button from './ui/Button';
import Card from './ui/Card';

interface ModelDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  model: Model | FileSystemModel | null;
}

const ModelDetailsModal: React.FC<ModelDetailsModalProps> = ({ isOpen, onClose, model }) => {
  const [validation, setValidation] = useState<ModelValidationResult | null>(null);
  const [diskSpace, setDiskSpace] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && model) {
      loadModelDetails();
    }
  }, [isOpen, model]);

  const loadModelDetails = async () => {
    if (!model) return;

    setLoading(true);
    try {
      // Load validation if it's a local model
      if ('metadata' in model) {
        const [validationResult, space] = await Promise.all([
          localApi.validateLocalModel(model.path),
          localApi.getDiskSpace()
        ]);
        setValidation(validationResult);
        setDiskSpace(space);
      } else {
        // For mock models, just get disk space
        const space = await localApi.getDiskSpace();
        setDiskSpace(space);
      }
    } catch (error) {
      console.error('Error loading model details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!model || !('metadata' in model)) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${model.name}"? This action cannot be undone.`
    );

    if (confirmed) {
      try {
        const [author, ...nameParts] = model.modelId.split('/');
        const fileName = nameParts.join('/');
        await localApi.deleteLocalModel(author, fileName);
        onClose();
      } catch (error) {
        alert(error instanceof Error ? error.message : 'Failed to delete model');
      }
    }
  };

  const formatFileSize = (bytes: number): string => {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!model) return null;

  const isLocalModel = 'metadata' in model;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Model Details: ${model.name}`} size="large">
      <div className="space-y-6">
        {/* Basic Information */}
        <Card>
          <h3 className="font-semibold mb-4">Basic Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-gray-400 mb-1">Name</div>
              <div className="font-medium">{model.name}</div>
            </div>
            <div>
              <div className="text-sm text-gray-400 mb-1">Format</div>
              <Badge color="blue">{model.format}</Badge>
            </div>
            <div>
              <div className="text-sm text-gray-400 mb-1">Quantization</div>
              <Badge color="purple">{model.quantization}</Badge>
            </div>
            <div>
              <div className="text-sm text-gray-400 mb-1">Size</div>
              <div className="font-medium">
                {model.size}
                {isLocalModel && (
                  <span className="text-gray-400 ml-2">
                    ({formatFileSize(model.sizeBytes)})
                  </span>
                )}
              </div>
            </div>
            {isLocalModel && (
              <>
                <div>
                  <div className="text-sm text-gray-400 mb-1">Author</div>
                  <div className="font-medium">{model.author}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-400 mb-1">Model ID</div>
                  <div className="font-medium font-mono text-sm">{model.modelId}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-400 mb-1">Created</div>
                  <div className="font-medium">{formatDate(model.createdAt)}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-400 mb-1">Last Modified</div>
                  <div className="font-medium">{formatDate(model.lastModified)}</div>
                </div>
              </>
            )}
          </div>

          {/* Tags */}
          <div className="mt-4">
            <div className="text-sm text-gray-400 mb-2">Tags</div>
            <div className="flex flex-wrap gap-2">
              {model.tags.map(tag => (
                <Badge key={tag} color="green" size="sm">{tag}</Badge>
              ))}
            </div>
          </div>

          {/* File Path */}
          <div className="mt-4">
            <div className="text-sm text-gray-400 mb-1">File Path</div>
            <div className="font-mono text-sm bg-gray-800 p-2 rounded break-all">
              {model.path}
            </div>
          </div>
        </Card>

        {/* Validation Results */}
        {isLocalModel && validation && (
          <Card>
            <h3 className="font-semibold mb-4">Validation Results</h3>
            <div className="space-y-3">
              {/* Validation Status */}
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${validation.isValid ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="font-medium">
                  {validation.isValid ? 'Model is valid' : 'Model has issues'}
                </span>
              </div>

              {/* Detected Information */}
              {(validation.detectedFormat || validation.detectedQuantization) && (
                <div>
                  <div className="text-sm text-gray-400 mb-2">Detected Properties</div>
                  <div className="flex flex-wrap gap-2">
                    {validation.detectedFormat && (
                      <Badge color="blue">Format: {validation.detectedFormat}</Badge>
                    )}
                    {validation.detectedQuantization && (
                      <Badge color="purple">Quantization: {validation.detectedQuantization}</Badge>
                    )}
                    {validation.modelSize && (
                      <Badge color="gray">Size: {formatFileSize(validation.modelSize)}</Badge>
                    )}
                  </div>
                </div>
              )}

              {/* Errors */}
              {validation.errors.length > 0 && (
                <div>
                  <div className="text-sm text-red-400 mb-2">Errors ({validation.errors.length})</div>
                  <div className="space-y-1">
                    {validation.errors.map((error, index) => (
                      <div key={index} className="text-sm text-red-300">
                        <span className="font-medium">{error.field}:</span> {error.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Warnings */}
              {validation.warnings.length > 0 && (
                <div>
                  <div className="text-sm text-yellow-400 mb-2">Warnings ({validation.warnings.length})</div>
                  <div className="space-y-1">
                    {validation.warnings.map((warning, index) => (
                      <div key={index} className="text-sm text-yellow-300">
                        <span className="font-medium">{warning.field}:</span> {warning.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Disk Space Information */}
        {diskSpace && (
          <Card>
            <h3 className="font-semibold mb-4">Storage Information</h3>
            <div className="space-y-3">
              <div>
                <div className="text-sm text-gray-400 mb-2">Disk Usage</div>
                <div className="bg-gray-800 rounded-full h-4 overflow-hidden">
                  <div
                    className="bg-blue-500 h-full transition-all duration-300"
                    style={{ width: `${(diskSpace.used / diskSpace.total) * 100}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-sm text-gray-400 mt-1">
                  <span>Used: {formatFileSize(diskSpace.used)}</span>
                  <span>Free: {formatFileSize(diskSpace.free)}</span>
                  <span>Total: {formatFileSize(diskSpace.total)}</span>
                </div>
              </div>

              <div className="text-sm text-gray-400">
                {diskSpace.free > 10 * 1024 * 1024 * 1024 ? (
                  <span className="text-green-400">✓ Plenty of disk space available</span>
                ) : diskSpace.free > 1024 * 1024 * 1024 ? (
                  <span className="text-yellow-400">⚠ Low disk space - consider freeing up space</span>
                ) : (
                  <span className="text-red-400">⚠ Very low disk space - free up space immediately</span>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* Actions */}
        <Card>
          <h3 className="font-semibold mb-4">Actions</h3>
          <div className="flex flex-wrap gap-2">
            {isLocalModel && (
              <>
                <Button variant="danger" onClick={handleDelete}>
                  Delete Model
                </Button>
                <Button variant="secondary" disabled>
                  Move Model
                </Button>
                <Button variant="secondary" disabled>
                  Rename Model
                </Button>
              </>
            )}
            <Button variant="secondary" disabled>
              Export Metadata
            </Button>
            <Button variant="secondary" disabled>
              Create Copy
            </Button>
            <Button variant="secondary" disabled>
              Verify Integrity
            </Button>
          </div>
        </Card>

        {/* Close Button */}
        <div className="flex justify-end">
          <Button onClick={onClose}>Close</Button>
        </div>
      </div>
    </Modal>
  );
};

export default ModelDetailsModal;