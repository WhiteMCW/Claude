/**
 * BLTN Outlook Add-in Entry Point
 *
 * Supports both Outlook and standalone demo mode.
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import App from './App';

// Check if we're in Outlook or standalone mode
const isOutlook = (): boolean => {
  try {
    return typeof Office !== 'undefined' && Office.context !== undefined;
  } catch {
    return false;
  }
};

const renderApp = () => {
  const container = document.getElementById('root');
  if (container) {
    const root = createRoot(container);
    root.render(
      <React.StrictMode>
        <FluentProvider theme={webLightTheme}>
          <App demoMode={!isOutlook()} />
        </FluentProvider>
      </React.StrictMode>
    );
  }
};

// Try to initialize with Office.js, fall back to standalone mode
if (typeof Office !== 'undefined') {
  Office.onReady((info) => {
    console.log('Office.js ready:', info);
    renderApp();
  });

  // Fallback if Office.onReady doesn't fire (standalone mode)
  setTimeout(() => {
    const container = document.getElementById('root');
    if (container && container.querySelector('.loading-container')) {
      console.log('Office.js timeout - switching to demo mode');
      renderApp();
    }
  }, 2000);
} else {
  // No Office.js - run in demo mode immediately
  console.log('No Office.js detected - running in demo mode');
  document.addEventListener('DOMContentLoaded', renderApp);
}
