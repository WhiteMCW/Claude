/**
 * Main App Component
 *
 * Supports both Outlook integration and standalone demo mode.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Spinner,
  MessageBar,
  MessageBarBody,
  Badge,
  makeStyles,
  tokens,
} from '@fluentui/react-components';

import type { AuthState, BulletinQueueItem, EmailInfo, DetectionResult, UserSettings } from '../types';
import { authService } from '../services/auth';
import { detectionService } from '../services/detection';
import { apiService } from '../services/api';
import { MOCK_EMAILS } from '../services/mockData';

import Login from './components/Login';
import Header from './components/Header';
import BulletinQueue from './components/BulletinQueue';
import PostEditor from './components/PostEditor';
import Settings from './components/Settings';
import CurrentEmailCard from './components/CurrentEmailCard';
import DemoEmailSelector from './components/DemoEmailSelector';

// ============================================================================
// Styles
// ============================================================================

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    backgroundColor: tokens.colorNeutralBackground1,
  },
  demoBanner: {
    backgroundColor: tokens.colorPaletteBerryBackground2,
    color: tokens.colorNeutralForegroundOnBrand,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}`,
    textAlign: 'center',
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
  },
  content: {
    flex: 1,
    overflow: 'auto',
    padding: tokens.spacingVerticalM,
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    gap: tokens.spacingVerticalM,
  },
  section: {
    marginBottom: tokens.spacingVerticalL,
  },
  sectionTitle: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    marginBottom: tokens.spacingVerticalS,
    color: tokens.colorNeutralForeground1,
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
});

// ============================================================================
// Types
// ============================================================================

type View = 'main' | 'editor' | 'settings';

interface AppProps {
  demoMode?: boolean;
}

interface AppState {
  isLoading: boolean;
  authState: AuthState;
  currentEmail: EmailInfo | null;
  currentDetection: DetectionResult | null;
  queue: BulletinQueueItem[];
  settings: UserSettings | null;
  error: string | null;
  view: View;
  editingItem: BulletinQueueItem | null;
  selectedDemoEmailIndex: number;
}

// ============================================================================
// Component
// ============================================================================

const App: React.FC<AppProps> = ({ demoMode = false }) => {
  const styles = useStyles();

  const [state, setState] = useState<AppState>({
    isLoading: true,
    authState: {
      isAuthenticated: false,
      user: null,
      accessToken: null,
      refreshToken: null,
      expiresAt: null,
    },
    currentEmail: null,
    currentDetection: null,
    queue: [],
    settings: null,
    error: null,
    view: 'main',
    editingItem: null,
    selectedDemoEmailIndex: 0,
  });

  // ==========================================================================
  // Email Analysis
  // ==========================================================================

  const analyzeEmail = useCallback(async (email: EmailInfo) => {
    try {
      const detection = await detectionService.analyzeEmail(email);
      setState(prev => ({
        ...prev,
        currentEmail: email,
        currentDetection: detection,
      }));
    } catch (error) {
      console.error('Email analysis error:', error);
    }
  }, []);

  const analyzeCurrentOutlookEmail = useCallback(async () => {
    if (demoMode) return;

    try {
      const item = (Office as any).context?.mailbox?.item;
      if (!item) {
        setState(prev => ({ ...prev, currentEmail: null, currentDetection: null }));
        return;
      }

      const emailInfo: EmailInfo = {
        id: item.itemId || 'unknown',
        subject: item.subject || 'No Subject',
        from: {
          emailAddress: item.from?.emailAddress || 'unknown',
          displayName: item.from?.displayName || 'Unknown',
        },
        receivedAt: item.dateTimeCreated?.toISOString() || new Date().toISOString(),
        attachments: item.attachments?.map((att: any) => ({
          id: att.id,
          name: att.name,
          contentType: att.contentType,
          size: att.size,
          isInline: att.isInline,
        })) || [],
      };

      await analyzeEmail(emailInfo);
    } catch (error) {
      console.error('Outlook email analysis error:', error);
    }
  }, [demoMode, analyzeEmail]);

  // ==========================================================================
  // Initialization
  // ==========================================================================

  useEffect(() => {
    const initialize = async () => {
      try {
        // Initialize auth
        const authState = authService.initialize();

        // Load queue
        const queue = await apiService.getQueue();

        // Load settings if authenticated
        let settings: UserSettings | null = null;
        if (authState.isAuthenticated) {
          settings = await authService.getSettings();
        }

        setState(prev => ({
          ...prev,
          isLoading: false,
          authState,
          queue,
          settings,
        }));

        // Set up email handling
        if (demoMode) {
          // Demo mode: analyze first mock email
          await analyzeEmail(MOCK_EMAILS[0]);
        } else {
          // Outlook mode: analyze current email
          await analyzeCurrentOutlookEmail();

          // Listen for item changes
          try {
            (Office as any).context?.mailbox?.addHandlerAsync(
              (Office as any).EventType.ItemChanged,
              () => analyzeCurrentOutlookEmail()
            );
          } catch (e) {
            console.log('Could not add item change handler');
          }
        }
      } catch (error) {
        console.error('Initialization error:', error);
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Failed to initialize. Please refresh.',
        }));
      }
    };

    initialize();
  }, [demoMode, analyzeEmail, analyzeCurrentOutlookEmail]);

  // ==========================================================================
  // Demo Mode: Email Selection
  // ==========================================================================

  const handleDemoEmailSelect = async (index: number) => {
    setState(prev => ({ ...prev, selectedDemoEmailIndex: index }));
    await analyzeEmail(MOCK_EMAILS[index]);
  };

  // ==========================================================================
  // Auth Handlers
  // ==========================================================================

  const handleLogin = async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const authState = await authService.login();
      const settings = await authService.getSettings();

      setState(prev => ({
        ...prev,
        isLoading: false,
        authState,
        settings,
      }));
    } catch (error) {
      console.error('Login error:', error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Login failed. Please try again.',
      }));
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    setState(prev => ({
      ...prev,
      authState: {
        isAuthenticated: false,
        user: null,
        accessToken: null,
        refreshToken: null,
        expiresAt: null,
      },
      settings: null,
    }));
  };

  // ==========================================================================
  // Navigation
  // ==========================================================================

  const handleOpenSettings = () => {
    setState(prev => ({ ...prev, view: 'settings' }));
  };

  const handleCloseSettings = () => {
    setState(prev => ({ ...prev, view: 'main' }));
  };

  const handleEditItem = (item: BulletinQueueItem) => {
    setState(prev => ({ ...prev, view: 'editor', editingItem: item }));
  };

  const handleCloseEditor = () => {
    setState(prev => ({ ...prev, view: 'main', editingItem: null }));
  };

  // ==========================================================================
  // Queue Management
  // ==========================================================================

  const handleAddToQueue = async (item: BulletinQueueItem) => {
    const newQueue = [...state.queue, item];
    setState(prev => ({ ...prev, queue: newQueue }));
    await apiService.saveQueue(newQueue);
  };

  const handleUpdateQueueItem = async (updatedItem: BulletinQueueItem) => {
    const newQueue = state.queue.map(item =>
      item.id === updatedItem.id ? updatedItem : item
    );
    setState(prev => ({ ...prev, queue: newQueue }));
    await apiService.saveQueue(newQueue);
  };

  const handleRemoveFromQueue = async (itemId: string) => {
    const newQueue = state.queue.filter(item => item.id !== itemId);
    setState(prev => ({ ...prev, queue: newQueue }));
    await apiService.saveQueue(newQueue);
  };

  const handleSettingsUpdate = async (settings: UserSettings) => {
    setState(prev => ({ ...prev, settings }));
  };

  // ==========================================================================
  // Render
  // ==========================================================================

  // Loading state
  if (state.isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingContainer}>
          <Spinner size="large" label="Loading BLTN..." />
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!state.authState.isAuthenticated) {
    return (
      <>
        {demoMode && (
          <div className={styles.demoBanner}>
            DEMO MODE - Running without Outlook
          </div>
        )}
        <Login onLogin={handleLogin} error={state.error} />
      </>
    );
  }

  // Settings view
  if (state.view === 'settings') {
    return (
      <div className={styles.container}>
        {demoMode && (
          <div className={styles.demoBanner}>
            DEMO MODE - Running without Outlook
          </div>
        )}
        <Header
          user={state.authState.user}
          onLogout={handleLogout}
          onOpenSettings={handleOpenSettings}
          showBackButton
          onBack={handleCloseSettings}
          title="Settings"
        />
        <div className={styles.content}>
          <Settings
            settings={state.settings!}
            onUpdate={handleSettingsUpdate}
            onClose={handleCloseSettings}
          />
        </div>
      </div>
    );
  }

  // Editor view
  if (state.view === 'editor' && state.editingItem) {
    return (
      <div className={styles.container}>
        {demoMode && (
          <div className={styles.demoBanner}>
            DEMO MODE - Running without Outlook
          </div>
        )}
        <Header
          user={state.authState.user}
          onLogout={handleLogout}
          onOpenSettings={handleOpenSettings}
          showBackButton
          onBack={handleCloseEditor}
          title="Edit Bulletin"
        />
        <div className={styles.content}>
          <PostEditor
            item={state.editingItem}
            onSave={handleUpdateQueueItem}
            onCancel={handleCloseEditor}
            onUpload={async (item) => {
              handleUpdateQueueItem(item);
              handleCloseEditor();
            }}
          />
        </div>
      </div>
    );
  }

  // Main view
  return (
    <div className={styles.container}>
      {demoMode && (
        <div className={styles.demoBanner}>
          DEMO MODE - Running without Outlook
        </div>
      )}
      <Header
        user={state.authState.user}
        onLogout={handleLogout}
        onOpenSettings={handleOpenSettings}
      />

      <div className={styles.content}>
        {state.error && (
          <MessageBar intent="error" className={styles.section}>
            <MessageBarBody>{state.error}</MessageBarBody>
          </MessageBar>
        )}

        {/* Demo Email Selector */}
        {demoMode && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>
              Select Email to Analyze
              <Badge appearance="outline" color="important">Demo</Badge>
            </div>
            <DemoEmailSelector
              emails={MOCK_EMAILS}
              selectedIndex={state.selectedDemoEmailIndex}
              onSelect={handleDemoEmailSelect}
            />
          </div>
        )}

        {/* Current Email Analysis */}
        {state.currentEmail && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>
              {demoMode ? 'Email Analysis' : 'Current Email'}
            </div>
            <CurrentEmailCard
              email={state.currentEmail}
              detection={state.currentDetection}
              onAddToQueue={handleAddToQueue}
              settings={state.settings!}
            />
          </div>
        )}

        {/* Bulletin Queue */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            Upload Queue ({state.queue.filter(i => i.status === 'pending' || i.status === 'reviewing').length})
          </div>
          <BulletinQueue
            items={state.queue}
            onEdit={handleEditItem}
            onRemove={handleRemoveFromQueue}
            onUpload={handleUpdateQueueItem}
          />
        </div>
      </div>
    </div>
  );
};

export default App;
