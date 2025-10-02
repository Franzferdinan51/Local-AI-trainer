import React, { useState, useEffect, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { TrainingJob, TrainingStatus, ResourceUsage, TrainingCheckpoint } from '../types';
import { localApi } from '../services/localApi';
import Card from './ui/Card';
import Badge from './ui/Badge';
import ProgressBar from './ui/ProgressBar';
import Modal from './ui/Modal';
import Button from './ui/Button';

const StatusBadge: React.FC<{ status: TrainingStatus }> = ({ status }) => {
    const colorMap: { [key in TrainingStatus]: 'yellow' | 'blue' | 'green' | 'red' } = {
        [TrainingStatus.PENDING]: 'yellow',
        [TrainingStatus.RUNNING]: 'blue',
        [TrainingStatus.COMPLETED]: 'green',
        [TrainingStatus.FAILED]: 'red',
    };
    return <Badge color={colorMap[status]}>{status}</Badge>;
};

const ResourceUsageBar: React.FC<{ usage: ResourceUsage; label: string; value: number; color: string }> = ({ usage, label, value, color }) => (
    <div className="space-y-1">
        <div className="flex justify-between text-xs">
            <span className="text-gray-400">{label}</span>
            <span className="text-gray-300">{value}%</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-2">
            <div
                className={`h-2 rounded-full transition-all duration-300 ${color}`}
                style={{ width: `${Math.min(100, value)}%` }}
            />
        </div>
    </div>
);

const GPUMetricsCard: React.FC<{ usage?: ResourceUsage['gpu'] }> = ({ usage }) => {
    if (!usage) return null;

    const getTempColor = (temp: number) => {
        if (temp < 70) return 'bg-green-500';
        if (temp < 80) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    return (
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
            <h4 className="text-white font-medium mb-3">GPU Metrics</h4>
            <div className="space-y-3">
                <ResourceUsageBar
                    usage={{} as ResourceUsage}
                    label="Utilization"
                    value={usage.utilization}
                    color="bg-blue-500"
                />
                <ResourceUsageBar
                    usage={{} as ResourceUsage}
                    label="Memory"
                    value={usage.memory}
                    color="bg-purple-500"
                />
                <div className="grid grid-cols-2 gap-4 text-sm">
                    {usage.temperature && (
                        <div>
                            <span className="text-gray-400">Temperature:</span>
                            <span className={`ml-2 font-medium ${usage.temperature > 80 ? 'text-red-400' : 'text-green-400'}`}>
                                {usage.temperature.toFixed(0)}°C
                            </span>
                        </div>
                    )}
                    {usage.power && (
                        <div>
                            <span className="text-gray-400">Power:</span>
                            <span className="ml-2 text-white font-medium">{usage.power.toFixed(0)}W</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const CheckpointManager: React.FC<{ checkpoints: TrainingCheckpoint[]; jobName: string }> = ({ checkpoints, jobName }) => {
    const [selectedCheckpoint, setSelectedCheckpoint] = useState<TrainingCheckpoint | null>(null);

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h4 className="text-white font-medium">Model Checkpoints</h4>
                <span className="text-sm text-gray-400">{checkpoints.length} checkpoints</span>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
                {checkpoints.map((checkpoint) => (
                    <div
                        key={checkpoint.id}
                        className="flex items-center justify-between p-3 bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 cursor-pointer transition-colors"
                        onClick={() => setSelectedCheckpoint(checkpoint)}
                    >
                        <div className="flex items-center space-x-3">
                            {checkpoint.isBest && (
                                <Badge color="green" size="sm">Best</Badge>
                            )}
                            <div>
                                <div className="text-sm font-medium text-white">
                                    Epoch {checkpoint.epoch}
                                </div>
                                <div className="text-xs text-gray-400">
                                    Step {checkpoint.step} • Loss: {checkpoint.loss.toFixed(4)}
                                    {checkpoint.val_loss && ` • Val Loss: ${checkpoint.val_loss.toFixed(4)}`}
                                </div>
                            </div>
                        </div>
                        <div className="text-xs text-gray-500">
                            {checkpoint.createdAt.toLocaleString()}
                        </div>
                    </div>
                ))}
            </div>

            {selectedCheckpoint && (
                <Modal
                    isOpen={!!selectedCheckpoint}
                    onClose={() => setSelectedCheckpoint(null)}
                    title={`Checkpoint Details: Epoch ${selectedCheckpoint.epoch}`}
                >
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div><span className="font-semibold text-gray-400">Epoch:</span> {selectedCheckpoint.epoch}</div>
                            <div><span className="font-semibold text-gray-400">Step:</span> {selectedCheckpoint.step}</div>
                            <div><span className="font-semibold text-gray-400">Loss:</span> {selectedCheckpoint.loss.toFixed(4)}</div>
                            <div><span className="font-semibold text-gray-400">Val Loss:</span> {selectedCheckpoint.val_loss?.toFixed(4) || 'N/A'}</div>
                        </div>
                        <div>
                            <div className="font-semibold text-gray-400 mb-1">Model Path:</div>
                            <div className="text-sm text-gray-300 font-mono bg-gray-900 p-2 rounded">
                                {selectedCheckpoint.modelPath}
                            </div>
                        </div>
                        <div className="flex space-x-2">
                            <Button size="sm">Download</Button>
                            <Button variant="secondary" size="sm">Resume Training</Button>
                            <Button variant="secondary" size="sm">Compare</Button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
};

const JobDetailsModal: React.FC<{
    job: TrainingJob | null;
    onClose: () => void;
    models: any[];
    datasets: any[];
}> = ({ job, onClose, models, datasets }) => {
    if (!job) return null;

    const baseModel = models.find(m => m.id === job.baseModelId);
    const dataset = datasets.find(d => d.id === job.datasetId);

    const formatDuration = (start: Date, end?: Date) => {
        const duration = (end || new Date()).getTime() - start.getTime();
        const minutes = Math.floor(duration / 60000);
        const seconds = Math.floor((duration % 60000) / 1000);
        return `${minutes}m ${seconds}s`;
    };

    const formatETA = (date?: Date) => {
        if (!date) return 'Calculating...';
        const now = new Date();
        const diff = date.getTime() - now.getTime();
        if (diff <= 0) return 'Soon';
        const hours = Math.floor(diff / 3600000);
        const minutes = Math.floor((diff % 3600000) / 60000);
        if (hours > 0) return `${hours}h ${minutes}m`;
        return `${minutes}m`;
    };

    return (
        <Modal isOpen={!!job} onClose={onClose} title={`Job Details: ${job.newModelName}`}>
            <div className="space-y-6 max-h-[80vh] overflow-y-auto">
                {/* Job Overview */}
                <div>
                    <h4 className="font-semibold text-white mb-3">Job Overview</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div><span className="font-semibold text-gray-400">Base Model:</span> {baseModel?.name || 'N/A'}</div>
                        <div><span className="font-semibold text-gray-400">Dataset:</span> {dataset?.name || 'N/A'}</div>
                        <div><span className="font-semibold text-gray-400">Status:</span> <StatusBadge status={job.status} /></div>
                        <div><span className="font-semibold text-gray-400">Progress:</span> {job.progress}%</div>
                        <div><span className="font-semibold text-gray-400">Current Epoch:</span> {job.currentEpoch || 0}/{job.epochs}</div>
                        <div><span className="font-semibold text-gray-400">Steps:</span> {job.completedSteps || 0}/{job.totalSteps || 0}</div>
                        {job.startedAt && (
                            <div><span className="font-semibold text-gray-400">Duration:</span> {formatDuration(job.startedAt, job.completedAt)}</div>
                        )}
                        {job.estimatedCompletion && job.status === TrainingStatus.RUNNING && (
                            <div><span className="font-semibold text-gray-400">ETA:</span> {formatETA(job.estimatedCompletion)}</div>
                        )}
                    </div>
                </div>

                {/* Training Parameters */}
                <div>
                    <h4 className="font-semibold text-white mb-3">Training Parameters</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div><span className="font-semibold text-gray-400">Learning Rate:</span> {job.learningRate.toExponential(2)}</div>
                        <div><span className="font-semibold text-gray-400">Batch Size:</span> {job.batchSize}</div>
                        <div><span className="font-semibold text-gray-400">Validation Split:</span> {(job.validationSplit || 0.1).toFixed(2)}</div>
                        <div><span className="font-semibold text-gray-400">Mixed Precision:</span> {job.mixedPrecision ? 'Yes' : 'No'}</div>
                    </div>
                </div>

                {/* Resource Usage */}
                {job.resourceUsage && (
                    <div>
                        <h4 className="font-semibold text-white mb-3">Resource Usage</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-3">
                                <ResourceUsageBar
                                    usage={job.resourceUsage}
                                    label="CPU Usage"
                                    value={job.resourceUsage.cpu}
                                    color="bg-orange-500"
                                />
                                <ResourceUsageBar
                                    usage={job.resourceUsage}
                                    label="Memory Usage"
                                    value={job.resourceUsage.memory}
                                    color="bg-cyan-500"
                                />
                                <ResourceUsageBar
                                    usage={job.resourceUsage}
                                    label="Disk Usage"
                                    value={job.resourceUsage.disk}
                                    color="bg-indigo-500"
                                />
                            </div>
                            <GPUMetricsCard usage={job.resourceUsage.gpu} />
                        </div>
                    </div>
                )}

                {/* Training Charts */}
                <div>
                    <h4 className="font-semibold text-white mb-3">Training Metrics</h4>
                    <div className="space-y-4">
                        <div>
                            <h5 className="text-sm font-medium text-gray-300 mb-2">Loss Curves</h5>
                            <ResponsiveContainer width="100%" height={250}>
                                <LineChart data={job.metrics} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                                    <XAxis dataKey="step" stroke="#A0AEC0" />
                                    <YAxis stroke="#A0AEC0" />
                                    <RechartsTooltip
                                        contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #2D3748' }}
                                        labelStyle={{ color: '#A0AEC0' }}
                                    />
                                    <Legend />
                                    <Line
                                        type="monotone"
                                        dataKey="loss"
                                        stroke="#3b82f6"
                                        strokeWidth={2}
                                        dot={false}
                                        name="Training Loss"
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="val_loss"
                                        stroke="#ef4444"
                                        strokeWidth={2}
                                        dot={false}
                                        name="Validation Loss"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>

                        {job.metrics.some(m => m.learning_rate) && (
                            <div>
                                <h5 className="text-sm font-medium text-gray-300 mb-2">Learning Rate Schedule</h5>
                                <ResponsiveContainer width="100%" height={150}>
                                    <AreaChart data={job.metrics} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                                        <XAxis dataKey="step" stroke="#A0AEC0" />
                                        <YAxis stroke="#A0AEC0" />
                                        <RechartsTooltip
                                            contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #2D3748' }}
                                            labelStyle={{ color: '#A0AEC0' }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="learning_rate"
                                            stroke="#10b981"
                                            fill="#10b981"
                                            fillOpacity={0.3}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>
                </div>

                {/* Checkpoints */}
                {job.checkpoints && job.checkpoints.length > 0 && (
                    <CheckpointManager checkpoints={job.checkpoints} jobName={job.newModelName} />
                )}

                {/* Error Message */}
                {job.errorMessage && (
                    <div className="bg-red-900 border border-red-700 rounded-lg p-4">
                        <h4 className="text-red-200 font-medium mb-2">Error Details</h4>
                        <p className="text-red-300 text-sm">{job.errorMessage}</p>
                    </div>
                )}

                {/* Logs */}
                <div>
                    <h4 className="font-semibold text-white mb-2">Training Logs</h4>
                    <div className="bg-gray-900 rounded-md p-4 h-64 overflow-y-auto font-mono text-sm">
                        {job.logs.map((log, index) => (
                            <div key={index} className="text-gray-300 hover:text-white transition-colors">
                                {log}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-2 pt-4 border-t border-gray-700">
                    {job.status === TrainingStatus.RUNNING && (
                        <>
                            <Button size="sm" onClick={() => localApi.pauseTrainingJob(job.id)}>
                                Pause
                            </Button>
                            <Button variant="secondary" size="sm" onClick={() => localApi.cancelTrainingJob(job.id)}>
                                Cancel
                            </Button>
                        </>
                    )}
                    {job.status === TrainingStatus.PENDING && (
                        <Button size="sm" onClick={() => localApi.resumeTrainingJob(job.id)}>
                            Resume
                        </Button>
                    )}
                    <Button variant="secondary" size="sm">
                        Export Logs
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

const TrainingMonitor: React.FC = () => {
    const [jobs, setJobs] = useState<TrainingJob[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedJob, setSelectedJob] = useState<TrainingJob | null>(null);
    const [models, setModels] = useState([]);
    const [datasets, setDatasets] = useState([]);
    const [filter, setFilter] = useState<TrainingStatus | 'all'>('all');
    const [autoRefresh, setAutoRefresh] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const [jobsData, modelsData, datasetsData] = await Promise.all([
                    localApi.getTrainingJobs(),
                    localApi.getModels(),
                    localApi.getDatasets(),
                ]);
                setJobs(jobsData);
                setModels(modelsData);
                setDatasets(datasetsData);
            } catch (error) {
                console.error('Failed to fetch data:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();

        let interval: NodeJS.Timeout;
        if (autoRefresh) {
            interval = setInterval(fetchData, 3000); // Poll every 3 seconds for real-time updates
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [autoRefresh]);

    const filteredJobs = useMemo(() => {
        if (filter === 'all') return jobs;
        return jobs.filter(job => job.status === filter);
    }, [jobs, filter]);

    const jobStats = useMemo(() => {
        const stats = {
            total: jobs.length,
            running: jobs.filter(j => j.status === TrainingStatus.RUNNING).length,
            completed: jobs.filter(j => j.status === TrainingStatus.COMPLETED).length,
            failed: jobs.filter(j => j.status === TrainingStatus.FAILED).length,
            pending: jobs.filter(j => j.status === TrainingStatus.PENDING).length,
        };
        return stats;
    }, [jobs]);

    if (isLoading && jobs.length === 0) {
        return (
            <div className="text-center p-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <div className="text-gray-400">Loading training jobs...</div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header with Stats and Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
                <div>
                    <h2 className="text-2xl font-bold text-white">Training Monitor</h2>
                    <div className="flex space-x-4 mt-2 text-sm">
                        <span className="text-gray-400">Total: {jobStats.total}</span>
                        <span className="text-blue-400">Running: {jobStats.running}</span>
                        <span className="text-green-400">Completed: {jobStats.completed}</span>
                        <span className="text-red-400">Failed: {jobStats.failed}</span>
                        <span className="text-yellow-400">Pending: {jobStats.pending}</span>
                    </div>
                </div>
                <div className="flex items-center space-x-3">
                    <label className="flex items-center space-x-2 text-sm text-gray-300">
                        <input
                            type="checkbox"
                            checked={autoRefresh}
                            onChange={(e) => setAutoRefresh(e.target.checked)}
                            className="rounded border-gray-600 bg-gray-700 text-blue-600 focus:ring-blue-500"
                        />
                        <span>Auto-refresh</span>
                    </label>
                    <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
                        Refresh
                    </Button>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-2">
                {(['all', ...Object.values(TrainingStatus)] as const).map(status => (
                    <button
                        key={status}
                        onClick={() => setFilter(status)}
                        className={`px-4 py-2 text-sm font-medium rounded-full transition-colors ${
                            filter === status
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                        }`}
                    >
                        {status === 'all' ? 'All Jobs' : status}
                        {status !== 'all' && (
                            <span className="ml-2 bg-gray-600 text-white text-xs px-2 py-0.5 rounded-full">
                                {status === TrainingStatus.RUNNING ? jobStats.running :
                                 status === TrainingStatus.COMPLETED ? jobStats.completed :
                                 status === TrainingStatus.FAILED ? jobStats.failed :
                                 status === TrainingStatus.PENDING ? jobStats.pending : 0}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Jobs Table */}
            <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-700">
                        <thead className="bg-gray-700">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                    Model Name
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                    Status
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                    Progress
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                    Epoch
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                    Duration
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                    Created
                                </th>
                                <th className="relative px-6 py-3">
                                    <span className="sr-only">Actions</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-gray-800 divide-y divide-gray-700">
                            {filteredJobs.map((job) => {
                                const duration = job.startedAt
                                    ? Math.round((new Date().getTime() - job.startedAt.getTime()) / 60000)
                                    : 0;

                                return (
                                    <tr key={job.id} className="hover:bg-gray-700 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div>
                                                <div className="text-sm font-medium text-white">{job.newModelName}</div>
                                                <div className="text-xs text-gray-400">
                                                    {models.find((m: any) => m.id === job.baseModelId)?.name || 'Unknown'}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <StatusBadge status={job.status} />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {job.status === TrainingStatus.RUNNING ? (
                                                <div className="flex items-center space-x-2">
                                                    <ProgressBar progress={job.progress} className="w-24" />
                                                    <span className="text-sm text-gray-300">{job.progress}%</span>
                                                </div>
                                            ) : (
                                                <span className="text-sm text-gray-400">
                                                    {job.status === TrainingStatus.COMPLETED ? '100%' : '--'}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                            {job.currentEpoch || 0}/{job.epochs}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                            {duration > 0 ? `${duration}m` : '--'}
                                            {job.estimatedCompletion && job.status === TrainingStatus.RUNNING && (
                                                <div className="text-xs text-blue-400">
                                                    ETA: {Math.round((job.estimatedCompletion.getTime() - Date.now()) / 60000)}m
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                                            {job.createdAt.toLocaleString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                onClick={() => setSelectedJob(job)}
                                            >
                                                Details
                                            </Button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {filteredJobs.length === 0 && (
                    <div className="text-center py-8 text-gray-400">
                        No training jobs found for the selected filter.
                    </div>
                )}
            </div>

            {/* Job Details Modal */}
            <JobDetailsModal
                job={selectedJob}
                onClose={() => setSelectedJob(null)}
                models={models}
                datasets={datasets}
            />
        </div>
    );
};

export default TrainingMonitor;