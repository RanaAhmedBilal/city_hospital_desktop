import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastContainer } from './components/common/ToastContainer';
import { initGlobalErrorHandlers } from './lib/globalErrorHandler';
import './styles/index.css';

// Initialize global uncaught error listeners for the renderer process
initGlobalErrorHandlers();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary fallbackTitle="City Hospital System Alert">
      <App />
      <ToastContainer />
    </ErrorBoundary>
  </React.StrictMode>
);

