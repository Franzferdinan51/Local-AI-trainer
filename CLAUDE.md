# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Local Model Trainer is a comprehensive web-based tool for managing, training, and fine-tuning local AI models. The application provides a unified interface for downloading models from Hugging Face, managing local datasets, and running training jobs with detailed monitoring, all on local hardware.

## Architecture

The application is built with React 19, TypeScript, and Vite. It follows a component-based architecture with clear separation between UI components, business logic, and data management.

### Key Components

- **App.tsx**: Main application router that manages page navigation between dashboard, model management, dataset management, training job creation, and monitoring
- **components/**: Reusable UI components including:
  - `Dashboard.tsx`: Overview page with quick actions and recent training jobs
  - `ModelManager.tsx`: Interface for managing AI models (GGUF, Safetensors, PyTorch, Transformers)
  - `DatasetManager.tsx`: Interface for managing datasets (CSV, JSONL, Parquet)
  - `TrainingJobCreator.tsx`: Form for creating new training jobs
  - `TrainingMonitor.tsx`: Real-time monitoring of training progress with metrics visualization
  - `ui/`: Shared UI components (Card, Button, ProgressBar, Badge)

### Data Management

- **types.ts**: Defines all TypeScript interfaces for models, datasets, training jobs, and enums
- **services/localApi.ts**: Mock API service with simulated training progress and data persistence
- **constants.tsx**: Navigation items, icons, and page titles configuration

### Build Configuration

- **vite.config.ts**: Vite configuration with environment variable handling for Gemini API integration
- **tsconfig.json**: TypeScript configuration
- **package.json**: Dependencies include React 19, Recharts for data visualization, and TypeScript

## Development Commands

```bash
# Install dependencies
npm install

# Set up environment variables
# Create .env.local file with GEMINI_API_KEY=your_gemini_api_key

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Key Features

- **Model Management**: Support for multiple model formats (GGUF, Safetensors, PyTorch, Transformers) with quantization options
- **Dataset Management**: Handle CSV, JSONL, and Parquet dataset formats
- **Training Job Creation**: Configure training parameters including epochs, learning rate, and batch size
- **Real-time Monitoring**: Live training progress with loss metrics and logs
- **Dashboard**: Overview of system state with quick actions and recent activity

## Environment Setup

The application requires a Gemini API key for AI integration. Set this in a `.env.local` file:

```
GEMINI_API_KEY=your_gemini_api_key
```

## File Structure

```
├── App.tsx                 # Main application component
├── components/             # React components
│   ├── Dashboard.tsx      # Overview dashboard
│   ├── ModelManager.tsx   # Model management interface
│   ├── DatasetManager.tsx # Dataset management interface
│   ├── TrainingJobCreator.tsx # Training job creation
│   ├── TrainingMonitor.tsx # Training monitoring
│   ├── ui/                # Shared UI components
│   ├── Header.tsx         # Application header
│   └── Sidebar.tsx        # Navigation sidebar
├── services/
│   └── localApi.ts        # Mock API service
├── types.ts               # TypeScript type definitions
├── constants.tsx          # Application constants
└── vite.config.ts         # Vite configuration
```

## Mock Data Implementation

The application currently uses mock data in `services/localApi.ts` for demonstration purposes. This includes:
- Pre-populated models (Qwen, Phi-3, Llama-3)
- Sample datasets (Alpaca, Dolly, SQuAD)
- Simulated training jobs with progress tracking

The mock API simulates realistic training progress with decreasing loss metrics over time and supports creating new training jobs that run in the background.