
import React, { useState, useEffect } from 'react';
import { Page, TrainingJob, TrainingStatus } from '../types';
import Card from './ui/Card';
import Button from './ui/Button';
import { localApi } from '../services/localApi';
import ProgressBar from './ui/ProgressBar';
import Badge from './ui/Badge';
import { ICONS } from '../constants';

interface DashboardProps {
    setActivePage: (page: Page) => void;
}

const StatusBadge: React.FC<{ status: TrainingStatus }> = ({ status }) => {
    const colorMap: { [key in TrainingStatus]: 'yellow' | 'blue' | 'green' | 'red' } = {
        [TrainingStatus.PENDING]: 'yellow',
        [TrainingStatus.RUNNING]: 'blue',
        [TrainingStatus.COMPLETED]: 'green',
        [TrainingStatus.FAILED]: 'red',
    };
    return <Badge color={colorMap[status]}>{status}</Badge>;
};

const Dashboard: React.FC<DashboardProps> = ({ setActivePage }) => {
    const [recentJobs, setRecentJobs] = useState<TrainingJob[]>([]);
    const [stats, setStats] = useState({ models: 0, datasets: 0, jobs: 0 });

    useEffect(() => {
        const fetchData = async () => {
            const jobs = await localApi.getTrainingJobs();
            setRecentJobs(jobs.slice(0, 3));
            const models = await localApi.getModels();
            const datasets = await localApi.getDatasets();
            setStats({ models: models.length, datasets: datasets.length, jobs: jobs.length });
        };
        fetchData();
    }, []);

    const QuickAction: React.FC<{ title: string; icon: JSX.Element; onClick: () => void }> = ({ title, icon, onClick }) => (
        <button onClick={onClick} className="flex flex-col items-center justify-center p-6 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors duration-200 w-full text-center">
             <svg className="h-10 w-10 mb-3 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">{icon}</svg>
            <span className="font-semibold text-white">{title}</span>
        </button>
    );

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <QuickAction title="New Training Job" icon={ICONS.new_training} onClick={() => setActivePage('new_training')} />
                <QuickAction title="Manage Models" icon={ICONS.models} onClick={() => setActivePage('models')} />
                <QuickAction title="Manage Datasets" icon={ICONS.datasets} onClick={() => setActivePage('datasets')} />
                <QuickAction title="Monitor Jobs" icon={ICONS.monitoring} onClick={() => setActivePage('monitoring')} />
            </div>

            <Card>
                <h2 className="text-xl font-bold mb-4 text-white">System Overview</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                    <div>
                        <p className="text-4xl font-bold text-primary-400">{stats.models}</p>
                        <p className="text-gray-400">Local Models</p>
                    </div>
                    <div>
                        <p className="text-4xl font-bold text-primary-400">{stats.datasets}</p>
                        <p className="text-gray-400">Managed Datasets</p>
                    </div>
                    <div>
                        <p className="text-4xl font-bold text-primary-400">{stats.jobs}</p>
                        <p className="text-gray-400">Completed Jobs</p>
                    </div>
                </div>
            </Card>

            <Card>
                <h2 className="text-xl font-bold mb-4 text-white">Recent Training Jobs</h2>
                <div className="space-y-4">
                    {recentJobs.length > 0 ? recentJobs.map(job => (
                        <div key={job.id} className="p-4 bg-gray-700 rounded-lg">
                            <div className="flex justify-between items-center">
                                <p className="font-semibold">{job.newModelName}</p>
                                <StatusBadge status={job.status} />
                            </div>
                            <p className="text-sm text-gray-400 mt-1">
                                Started: {job.startedAt ? job.startedAt.toLocaleString() : 'N/A'}
                            </p>
                            {job.status === TrainingStatus.RUNNING && (
                                <div className="mt-2">
                                    <ProgressBar progress={job.progress} />
                                    <p className="text-xs text-right text-gray-400 mt-1">{job.progress}% complete</p>
                                </div>
                            )}
                        </div>
                    )) : <p className="text-gray-400">No recent training jobs.</p>}
                </div>
                 <div className="mt-6 text-right">
                    <Button onClick={() => setActivePage('monitoring')}>View All Jobs</Button>
                </div>
            </Card>
        </div>
    );
};

export default Dashboard;
