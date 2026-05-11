import React from 'react';
import ReactDOM from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: '#1e1e30',
          color: '#e8e6ff',
          border: '1px solid rgba(124,107,255,0.3)',
          borderRadius: '12px',
          fontFamily: 'Manrope, sans-serif',
          fontSize: '13px',
        },
        success: { iconTheme: { primary: '#00e5b0', secondary: '#1e1e30' } },
        error: { iconTheme: { primary: '#ff5fa0', secondary: '#1e1e30' } },
      }}
    />
  </React.StrictMode>
);
