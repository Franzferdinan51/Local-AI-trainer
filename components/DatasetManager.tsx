
import React, { useState, useEffect } from 'react';
import { Dataset } from '../types';
import { localApi } from '../services/localApi';
import Card from './ui/Card';
import Button from './ui/Button';
import Badge from './ui/Badge';
import Modal from './ui/Modal';
import ProgressBar from './ui/ProgressBar';


const DatasetManager: React.FC = () => {
    const [datasets, setDatasets] = useState<Dataset[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isUploading, setIsUploading] = useState(false);

    useEffect(() => {
        localApi.getDatasets().then(data => {
            setDatasets(data);
            setIsLoading(false);
        });
    }, []);

    const handleUpload = () => {
        setIsUploading(true);
        setUploadProgress(0);
        const interval = setInterval(() => {
            setUploadProgress(prev => {
                const next = prev + 20;
                if (next >= 100) {
                    clearInterval(interval);
                    setIsUploading(false);
                     setTimeout(() => {
                        setIsUploadModalOpen(false);
                        // In a real app, you would refresh the dataset list here
                    }, 1000);
                    return 100;
                }
                return next;
            });
        }, 400);
    };

    if (isLoading) {
        return <div className="text-center p-8">Loading datasets...</div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold">Local Datasets</h2>
                <Button onClick={() => setIsUploadModalOpen(true)}>Upload Dataset</Button>
            </div>
            
            <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-700">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Name</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Format</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Size</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Rows</th>
                            <th scope="col" className="relative px-6 py-3">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-gray-800 divide-y divide-gray-700">
                        {datasets.map((dataset) => (
                            <tr key={dataset.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">{dataset.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300"><Badge color="purple">{dataset.format}</Badge></td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{dataset.size}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{dataset.rows.toLocaleString()}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    <Button variant="secondary" size="sm">Preview</Button>
                                    <Button variant="danger" size="sm">Delete</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal isOpen={isUploadModalOpen} onClose={() => setIsUploadModalOpen(false)} title="Upload Dataset">
                <div className="space-y-4">
                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-600 border-dashed rounded-md">
                        <div className="space-y-1 text-center">
                            <svg className="mx-auto h-12 w-12 text-gray-500" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <div className="flex text-sm text-gray-400">
                                <label htmlFor="file-upload" className="relative cursor-pointer bg-gray-800 rounded-md font-medium text-primary-500 hover:text-primary-400 focus-within:outline-none">
                                    <span>Upload a file</span>
                                    <input id="file-upload" name="file-upload" type="file" className="sr-only" />
                                </label>
                                <p className="pl-1">or drag and drop</p>
                            </div>
                            <p className="text-xs text-gray-500">CSV, JSONL, Parquet up to 500MB</p>
                        </div>
                    </div>
                     {isUploading || uploadProgress === 100 ? (
                        <div>
                            <ProgressBar progress={uploadProgress} />
                            <p className="text-center mt-2">{uploadProgress === 100 ? 'Upload Complete!' : 'Uploading...'}</p>
                        </div>
                    ) : (
                        <div className="text-right">
                             <Button onClick={handleUpload}>Upload</Button>
                        </div>
                    )}
                </div>
            </Modal>
        </div>
    );
};

export default DatasetManager;
