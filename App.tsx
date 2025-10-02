
import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import ModelManager from './components/ModelManager';
import DatasetManager from './components/DatasetManager';
import TrainingJobCreator from './components/TrainingJobCreator';
import TrainingMonitor from './components/TrainingMonitor';
import { Page } from './types';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  const renderContent = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard setActivePage={setCurrentPage} />;
      case 'models':
        return <ModelManager />;
      case 'datasets':
        return <DatasetManager />;
      case 'new_training':
        return <TrainingJobCreator setActivePage={setCurrentPage} />;
      case 'monitoring':
        return <TrainingMonitor />;
      default:
        return <Dashboard setActivePage={setCurrentPage} />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 font-sans">
      <Sidebar activePage={currentPage} setActivePage={setCurrentPage} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header currentPage={currentPage} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-900 p-6 lg:p-8">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default App;
