/**
 * Authentication Service
 *
 * Handles OAuth authentication flow with bltnapp.com.
 * Currently uses mock authentication for development.
 *
 * TODO: Replace mock implementation with real OAuth flow:
 * - Azure OIDC
 * - Azure SAML
 * - OneLogin (SAML)
 * - Okta OIDC
 * - Google SSO
 */

import type { AuthState, User, UserSettings } from '../types';

// ============================================================================
// Configuration
// ============================================================================

const CONFIG = {
  // TODO: Replace with production URLs
  authUrl: 'https://bltnapp.com/oauth/authorize',
  tokenUrl: 'https://api.bltnapp.com/oauth/token',
  clientId: 'outlook-addin', // TODO: Get from environment
  redirectUri: 'https://localhost:3000/auth/callback',
  scopes: ['read', 'write', 'bulletins'],
};

// ============================================================================
// State Management
// ============================================================================

let authState: AuthState = {
  isAuthenticated: false,
  user: null,
  accessToken: null,
  refreshToken: null,
  expiresAt: null,
};

const AUTH_STORAGE_KEY = 'bltn_auth_state';

// ============================================================================
// Mock Data (for development)
// ============================================================================

const MOCK_USER: User = {
  id: 'user_mock_001',
  email: 'officer.smith@metrocity.gov',
  name: 'Officer John Smith',
  agencyId: 'agency_001',
  agencyName: 'Metro City Police Department',
};

const MOCK_SETTINGS: UserSettings = {
  autoUploadEnabled: false,
  autoUploadConfidenceThreshold: 0.9,
  notifyOnDetection: true,
  trustedSenders: [
    'alerts@statepolice.gov',
    'bulletins@fbi.gov',
    'crime-alerts@countysheriff.gov',
  ],
  defaultAgencyId: 'agency_001',
};

// ============================================================================
// Auth Service
// ============================================================================

export const authService = {
  /**
   * Initialize auth state from storage
   */
  initialize(): AuthState {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AuthState;
        // Check if token is still valid
        if (parsed.expiresAt && parsed.expiresAt > Date.now()) {
          authState = parsed;
        }
      }
    } catch (error) {
      console.error('Failed to restore auth state:', error);
    }
    return authState;
  },

  /**
   * Get current auth state
   */
  getState(): AuthState {
    return authState;
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return authState.isAuthenticated &&
           authState.expiresAt !== null &&
           authState.expiresAt > Date.now();
  },

  /**
   * Get current user
   */
  getUser(): User | null {
    return authState.user;
  },

  /**
   * Get access token for API calls
   */
  getAccessToken(): string | null {
    if (!this.isAuthenticated()) {
      return null;
    }
    return authState.accessToken;
  },

  /**
   * Start OAuth login flow
   *
   * In production, this will redirect to bltnapp.com's OAuth page.
   * For development, we use mock authentication.
   */
  async login(): Promise<AuthState> {
    // TODO: Implement real OAuth flow
    // For now, use mock authentication
    return this.mockLogin();
  },

  /**
   * Mock login for development
   */
  async mockLogin(): Promise<AuthState> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const expiresAt = Date.now() + (60 * 60 * 1000); // 1 hour

    authState = {
      isAuthenticated: true,
      user: MOCK_USER,
      accessToken: 'mock_access_token_' + Date.now(),
      refreshToken: 'mock_refresh_token_' + Date.now(),
      expiresAt,
    };

    // Persist to storage
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authState));

    return authState;
  },

  /**
   * Logout and clear auth state
   */
  async logout(): Promise<void> {
    authState = {
      isAuthenticated: false,
      user: null,
      accessToken: null,
      refreshToken: null,
      expiresAt: null,
    };

    localStorage.removeItem(AUTH_STORAGE_KEY);
  },

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<AuthState> {
    if (!authState.refreshToken) {
      throw new Error('No refresh token available');
    }

    // TODO: Implement real token refresh
    // For now, just extend the mock token
    authState.expiresAt = Date.now() + (60 * 60 * 1000);
    authState.accessToken = 'mock_access_token_refreshed_' + Date.now();

    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authState));

    return authState;
  },

  /**
   * Get user settings
   */
  async getSettings(): Promise<UserSettings> {
    // TODO: Fetch from API
    // For now, return mock settings
    const stored = localStorage.getItem('bltn_user_settings');
    if (stored) {
      return JSON.parse(stored) as UserSettings;
    }
    return MOCK_SETTINGS;
  },

  /**
   * Update user settings
   */
  async updateSettings(settings: Partial<UserSettings>): Promise<UserSettings> {
    const current = await this.getSettings();
    const updated = { ...current, ...settings };

    // TODO: Save to API
    // For now, save to localStorage
    localStorage.setItem('bltn_user_settings', JSON.stringify(updated));

    return updated;
  },

  /**
   * Handle OAuth callback (for real OAuth flow)
   */
  async handleCallback(code: string): Promise<AuthState> {
    // TODO: Exchange code for tokens with bltnapp.com
    console.log('OAuth callback with code:', code);

    // For now, just do mock login
    return this.mockLogin();
  },
};

export default authService;
