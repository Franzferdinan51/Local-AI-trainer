import React, { useState, useEffect } from 'react';
import { Model, Dataset, Page, TrainingJobConfig, ValidationError, TrainingEstimation } from '../types';
import { localApi } from '../services/localApi';
import Card from './ui/Card';
import Button from './ui/Button';
import Input from './ui/Input';
import Select from './ui/Select';
import Tooltip from './ui/Tooltip';

interface TrainingJobCreatorProps {
    setActivePage: (page: Page) => void;
}

const InfoIcon: React.FC = () => (
    <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const WarningIcon: React.FC = () => (
    <svg className="h-5 w-5 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
);

const ErrorIcon: React.FC = () => (
    <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const ValidationAlert: React.FC<{ errors: ValidationError[] }> = ({ errors }) => {
    const errorCount = errors.filter(e => e.severity === 'error').length;
    const warningCount = errors.filter(e => e.severity === 'warning').length;

    if (errors.length === 0) return null;

    return (
        <div className="space-y-2">
            {errorCount > 0 && (
                <div className="bg-red-900 border border-red-700 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                        <ErrorIcon />
                        <h4 className="text-red-200 font-medium">Configuration Errors ({errorCount})</h4>
                    </div>
                    <ul className="space-y-1 text-sm text-red-300">
                        {errors.filter(e => e.severity === 'error').map((error, index) => (
                            <li key={index} className="flex items-start space-x-2">
                                <span className="text-red-400 mt-0.5">•</span>
                                <span>{error.message}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            {warningCount > 0 && (
                <div className="bg-yellow-900 border border-yellow-700 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                        <WarningIcon />
                        <h4 className="text-yellow-200 font-medium">Configuration Warnings ({warningCount})</h4>
                    </div>
                    <ul className="space-y-1 text-sm text-yellow-300">
                        {errors.filter(e => e.severity === 'warning').map((warning, index) => (
                            <li key={index} className="flex items-start space-x-2">
                                <span className="text-yellow-400 mt-0.5">•</span>
                                <span>{warning.message}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

const ResourceEstimation: React.FC<{ estimation: TrainingEstimation }> = ({ estimation }) => (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
        <h4 className="text-white font-medium mb-3">Resource Estimation</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
                <span className="text-gray-400">Estimated Time:</span>
                <span className="ml-2 text-white font-medium">{estimation.estimatedTime} minutes</span>
            </div>
            <div>
                <span className="text-gray-400">Memory Required:</span>
                <span className="ml-2 text-white font-medium">{estimation.estimatedMemory}</span>
            </div>
            <div>
                <span className="text-gray-400">Recommended Batch Size:</span>
                <span className="ml-2 text-white font-medium">{estimation.recommendedBatchSize}</span>
            </div>
            <div>
                <span className="text-gray-400">GPU Recommended:</span>
                <span className={`ml-2 font-medium ${estimation.hardwareRequirements.gpuRecommended ? 'text-green-400' : 'text-yellow-400'}`}>
                    {estimation.hardwareRequirements.gpuRecommended ? 'Yes' : 'No (CPU training possible)'}
                </span>
            </div>
        </div>
        <div className="mt-3 pt-3 border-t border-gray-700">
            <div className="text-xs text-gray-400">
                <div>Min Memory: {estimation.hardwareRequirements.minMemory}</div>
                <div>Recommended Memory: {estimation.hardwareRequirements.recommendedMemory}</div>
            </div>
        </div>
    </div>
);

const TrainingJobCreator: React.FC<TrainingJobCreatorProps> = ({ setActivePage }) => {
    const [models, setModels] = useState<Model[]>([]);
    const [datasets, setDatasets] = useState<Dataset[]>([]);
    const [config, setConfig] = useState<Partial<TrainingJobConfig>>({
        epochs: 3,
        learningRate: 2e-5,
        batchSize: 4,
        validationSplit: 0.1,
        saveEvery: 1,
        evalEvery: 100,
        warmupSteps: 100,
        weightDecay: 0.01,
        gradientClipping: 1.0,
        lrScheduler: 'cosine',
        mixedPrecision: true,
        gradientAccumulationSteps: 1,
        maxGradNorm: 1.0,
        seed: 42
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
    const [resourceEstimation, setResourceEstimation] = useState<TrainingEstimation | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            const [modelsData, datasetsData] = await Promise.all([
                localApi.getModels(),
                localApi.getDatasets(),
            ]);
            setModels(modelsData);
            setDatasets(datasetsData);
        };
        fetchData();
    }, []);

    useEffect(() => {
        const validateAndEstimate = async () => {
            if (config.baseModelId && config.datasetId && config.epochs && config.learningRate && config.batchSize) {
                try {
                    const [validation, estimation] = await Promise.all([
                        localApi.validateTrainingConfig(config as TrainingJobConfig),
                        localApi.estimateTrainingResources(config as TrainingJobConfig)
                    ]);
                    setValidationErrors(validation);
                    setResourceEstimation(estimation);
                } catch (error) {
                    console.error('Validation failed:', error);
                }
            }
        };

        validateAndEstimate();
    }, [config]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;

        let parsedValue: any = value;

        if (name === 'epochs' || name === 'batchSize' || name === 'saveEvery' || name === 'evalEvery' ||
            name === 'warmupSteps' || name === 'gradientAccumulationSteps' || name === 'seed') {
            parsedValue = parseInt(value) || 0;
        } else if (name === 'learningRate' || name === 'weightDecay' || name === 'gradientClipping' || name === 'maxGradNorm') {
            parsedValue = parseFloat(value) || 0;
        } else if (name === 'validationSplit') {
            parsedValue = parseFloat(value) || 0;
        } else if (name === 'mixedPrecision') {
            parsedValue = (e.target as HTMLInputElement).checked;
        }

        setConfig(prev => ({ ...prev, [name]: parsedValue }));
    };

    const handleSubmit = async () => {
        const errors = validationErrors.filter(v => v.severity === 'error');
        if (errors.length > 0) {
            alert('Please fix configuration errors before starting training.');
            return;
        }

        setIsSubmitting(true);
        try {
            await localApi.startTrainingJob(config as TrainingJobConfig);
            setActivePage('monitoring');
        } catch (error) {
            alert(`Failed to start training: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const canSubmit = config.baseModelId && config.datasetId && config.newModelName &&
                     validationErrors.filter(v => v.severity === 'error').length === 0;

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <Card>
                <h3 className="text-lg font-medium leading-6 text-white mb-4">1. Project Setup</h3>
                <div className="grid grid-cols-1 gap-6">
                    <div>
                        <Input
                            label="New Model Name"
                            name="newModelName"
                            value={config.newModelName || ''}
                            onChange={handleInputChange}
                            placeholder="e.g., Llama-3-Storywriter"
                            required
                        />
                        <p className="mt-1 text-sm text-gray-400">
                            This will be the name of your fine-tuned model
                        </p>
                    </div>
                </div>
            </Card>

            <Card>
                <h3 className="text-lg font-medium leading-6 text-white mb-4">2. Select Model and Dataset</h3>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                        <Select label="Base Model" name="baseModelId" value={config.baseModelId || ''} onChange={handleInputChange} required>
                            <option value="">Select a model</option>
                            {models.map(m => (
                                <option key={m.id} value={m.id}>
                                    {m.name} ({m.size}, {m.format})
                                </option>
                            ))}
                        </Select>
                        {config.baseModelId && (
                            <div className="mt-2 text-sm text-gray-400">
                                {models.find(m => m.id === config.baseModelId)?.tags.join(', ')}
                            </div>
                        )}
                    </div>
                    <div>
                        <Select label="Dataset" name="datasetId" value={config.datasetId || ''} onChange={handleInputChange} required>
                            <option value="">Select a dataset</option>
                            {datasets.map(d => (
                                <option key={d.id} value={d.id}>
                                    {d.name} ({d.size}, {d.rows.toLocaleString()} rows)
                                </option>
                            ))}
                        </Select>
                        {config.datasetId && (
                            <div className="mt-2 text-sm text-gray-400">
                                Format: {datasets.find(d => d.id === config.datasetId)?.format}
                            </div>
                        )}
                    </div>
                </div>

                {resourceEstimation && (
                    <div className="mt-6">
                        <ResourceEstimation estimation={resourceEstimation} />
                    </div>
                )}
            </Card>

            <Card>
                <h3 className="text-lg font-medium leading-6 text-white mb-4">3. Basic Training Parameters</h3>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                    <div className="flex items-center space-x-2">
                        <Input
                            label="Epochs"
                            type="number"
                            name="epochs"
                            value={config.epochs}
                            onChange={handleInputChange}
                            min="1"
                            max="100"
                        />
                        <Tooltip text="Number of times the model will see the entire dataset."><InfoIcon /></Tooltip>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Input
                            label="Learning Rate"
                            type="number"
                            name="learningRate"
                            value={config.learningRate}
                            onChange={handleInputChange}
                            step="1e-6"
                            min="1e-7"
                            max="1e-2"
                        />
                        <Tooltip text="Controls how much to change the model in response to the estimated error."><InfoIcon /></Tooltip>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Input
                            label="Batch Size"
                            type="number"
                            name="batchSize"
                            value={config.batchSize}
                            onChange={handleInputChange}
                            min="1"
                            max="128"
                        />
                        <Tooltip text="Number of training examples utilized in one iteration."><InfoIcon /></Tooltip>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 mt-6">
                    <div className="flex items-center space-x-2">
                        <Input
                            label="Validation Split"
                            type="number"
                            name="validationSplit"
                            value={config.validationSplit}
                            onChange={handleInputChange}
                            step="0.1"
                            min="0.05"
                            max="0.5"
                        />
                        <Tooltip text="Fraction of dataset used for validation (0.1 = 10%)."><InfoIcon /></Tooltip>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Input
                            label="Save Every (epochs)"
                            type="number"
                            name="saveEvery"
                            value={config.saveEvery}
                            onChange={handleInputChange}
                            min="1"
                        />
                        <Tooltip text="Create model checkpoint every N epochs."><InfoIcon /></Tooltip>
                    </div>
                </div>
            </Card>

            <Card>
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium leading-6 text-white">4. Advanced Training Options</h3>
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowAdvanced(!showAdvanced)}
                    >
                        {showAdvanced ? 'Hide' : 'Show'} Advanced
                    </Button>
                </div>

                {showAdvanced && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                            <div className="flex items-center space-x-2">
                                <Input
                                    label="Eval Every (steps)"
                                    type="number"
                                    name="evalEvery"
                                    value={config.evalEvery}
                                    onChange={handleInputChange}
                                    min="10"
                                />
                                <Tooltip text="Run validation every N steps."><InfoIcon /></Tooltip>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Input
                                    label="Warmup Steps"
                                    type="number"
                                    name="warmupSteps"
                                    value={config.warmupSteps}
                                    onChange={handleInputChange}
                                    min="0"
                                />
                                <Tooltip text="Number of steps for learning rate warmup."><InfoIcon /></Tooltip>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Input
                                    label="Weight Decay"
                                    type="number"
                                    name="weightDecay"
                                    value={config.weightDecay}
                                    onChange={handleInputChange}
                                    step="0.001"
                                    min="0"
                                />
                                <Tooltip text="L2 regularization strength."><InfoIcon /></Tooltip>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                            <div className="flex items-center space-x-2">
                                <Input
                                    label="Gradient Clipping"
                                    type="number"
                                    name="gradientClipping"
                                    value={config.gradientClipping}
                                    onChange={handleInputChange}
                                    step="0.1"
                                    min="0"
                                />
                                <Tooltip text="Maximum gradient norm before clipping."><InfoIcon /></Tooltip>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Select label="LR Scheduler" name="lrScheduler" value={config.lrScheduler} onChange={handleInputChange}>
                                    <option value="linear">Linear</option>
                                    <option value="cosine">Cosine</option>
                                    <option value="constant">Constant</option>
                                </Select>
                                <Tooltip text="Learning rate schedule."><InfoIcon /></Tooltip>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Input
                                    label="Gradient Accumulation Steps"
                                    type="number"
                                    name="gradientAccumulationSteps"
                                    value={config.gradientAccumulationSteps}
                                    onChange={handleInputChange}
                                    min="1"
                                />
                                <Tooltip text="Simulate larger batch sizes with multiple steps."><InfoIcon /></Tooltip>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                            <div className="flex items-center space-x-2">
                                <Input
                                    label="Max Gradient Norm"
                                    type="number"
                                    name="maxGradNorm"
                                    value={config.maxGradNorm}
                                    onChange={handleInputChange}
                                    step="0.1"
                                    min="0"
                                />
                                <Tooltip text="Maximum allowed gradient norm."><InfoIcon /></Tooltip>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Input
                                    label="Random Seed"
                                    type="number"
                                    name="seed"
                                    value={config.seed}
                                    onChange={handleInputChange}
                                    min="0"
                                />
                                <Tooltip text="Seed for reproducible training."><InfoIcon /></Tooltip>
                            </div>
                        </div>

                        <div className="flex items-center space-x-3">
                            <input
                                type="checkbox"
                                id="mixedPrecision"
                                name="mixedPrecision"
                                checked={config.mixedPrecision || false}
                                onChange={handleInputChange}
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-600 rounded bg-gray-700"
                            />
                            <label htmlFor="mixedPrecision" className="text-sm font-medium text-gray-300">
                                Use Mixed Precision Training
                            </label>
                            <Tooltip text="Enable mixed precision to reduce memory usage and speed up training."><InfoIcon /></Tooltip>
                        </div>
                    </div>
                )}
            </Card>

            {validationErrors.length > 0 && (
                <Card>
                    <ValidationAlert errors={validationErrors} />
                </Card>
            )}

            <div className="flex justify-end space-x-3">
                <Button variant="secondary" onClick={() => setActivePage('dashboard')}>Cancel</Button>
                <Button
                    onClick={handleSubmit}
                    disabled={!canSubmit || isSubmitting}
                    className="min-w-[120px]"
                >
                    {isSubmitting ? 'Starting Job...' : 'Start Training'}
                </Button>
            </div>
        </div>
    );
};

export default TrainingJobCreator;