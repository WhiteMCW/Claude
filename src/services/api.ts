/**
 * BLTN API Client
 *
 * Handles all API communication with bltnapp.com.
 * Currently uses mock responses for development.
 */

import type {
  BLTNPost,
  Agency,
  ApiResponse,
  PaginatedResponse,
  UploadResponse,
  BulletinQueueItem,
  InteractionEvent,
} from '../types';
import { authService } from './auth';

// ============================================================================
// Configuration
// ============================================================================

const API_BASE_URL = 'https://api.bltnapp.com/v1'; // TODO: Use environment variable

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_AGENCIES: Agency[] = [
  { id: 'agency_001', name: 'Metro City Police Department', aliases: ['MCPD', 'Metro PD'], domain: 'metrocity.gov', state: 'CA', type: 'police' },
  { id: 'agency_002', name: 'County Sheriff\'s Office', aliases: ['Sheriff', 'CSO'], domain: 'countysheriff.gov', state: 'CA', type: 'sheriff' },
  { id: 'agency_003', name: 'State Police', aliases: ['State Patrol', 'SP'], domain: 'statepolice.gov', state: 'CA', type: 'state' },
  { id: 'agency_004', name: 'Federal Bureau of Investigation', aliases: ['FBI'], domain: 'fbi.gov', type: 'federal' },
  { id: 'agency_005', name: 'Drug Enforcement Administration', aliases: ['DEA'], domain: 'dea.gov', type: 'federal' },
  { id: 'agency_006', name: 'U.S. Marshals Service', aliases: ['Marshals', 'USMS'], domain: 'usmarshals.gov', type: 'federal' },
  { id: 'agency_007', name: 'Riverside Police Department', aliases: ['RPD'], domain: 'riversidepd.gov', state: 'CA', type: 'police' },
  { id: 'agency_008', name: 'Oakland Police Department', aliases: ['OPD'], domain: 'oaklandpd.gov', state: 'CA', type: 'police' },
];

// ============================================================================
// HTTP Client
// ============================================================================

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = authService.getAccessToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  // TODO: Replace with real API calls
  // For now, return mock responses
  console.log(`[API Mock] ${options.method || 'GET'} ${endpoint}`, options.body);

  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 500));

  return {
    success: true,
    data: undefined as unknown as T,
  };
}

// ============================================================================
// API Service
// ============================================================================

export const apiService = {
  // ==========================================================================
  // Agencies
  // ==========================================================================

  /**
   * Get list of agencies for autocomplete
   */
  async getAgencies(search?: string): Promise<Agency[]> {
    // TODO: Real API call
    // return apiRequest<Agency[]>(`/agencies?search=${search}`);

    // Mock implementation
    if (!search) {
      return MOCK_AGENCIES;
    }

    const searchLower = search.toLowerCase();
    return MOCK_AGENCIES.filter(agency =>
      agency.name.toLowerCase().includes(searchLower) ||
      agency.aliases.some(alias => alias.toLowerCase().includes(searchLower)) ||
      (agency.domain && agency.domain.toLowerCase().includes(searchLower))
    );
  },

  /**
   * Get agency by ID
   */
  async getAgency(id: string): Promise<Agency | null> {
    // TODO: Real API call
    return MOCK_AGENCIES.find(a => a.id === id) || null;
  },

  /**
   * Find agency by email domain
   */
  async findAgencyByDomain(domain: string): Promise<Agency | null> {
    // TODO: Real API call
    const domainLower = domain.toLowerCase();
    return MOCK_AGENCIES.find(a =>
      a.domain && domainLower.includes(a.domain.toLowerCase())
    ) || null;
  },

  // ==========================================================================
  // Bulletins / Posts
  // ==========================================================================

  /**
   * Upload a new bulletin/post
   */
  async uploadBulletin(
    post: Partial<BLTNPost>,
    interactions: InteractionEvent[]
  ): Promise<UploadResponse> {
    // TODO: Real API call
    console.log('[API Mock] Uploading bulletin:', post);
    console.log('[API Mock] Interactions:', interactions);

    // Simulate upload
    await new Promise(resolve => setTimeout(resolve, 1500));

    return {
      postId: 'post_' + Date.now(),
      status: 'processing',
      ocrJobId: 'ocr_' + Date.now(),
    };
  },

  /**
   * Get bulletin status
   */
  async getBulletinStatus(postId: string): Promise<{ status: string; post?: BLTNPost }> {
    // TODO: Real API call
    return {
      status: 'completed',
    };
  },

  /**
   * Get user's recent bulletins
   */
  async getRecentBulletins(
    limit = 20,
    offset = 0
  ): Promise<PaginatedResponse<BLTNPost>> {
    // TODO: Real API call
    return {
      items: [],
      total: 0,
      limit,
      offset,
    };
  },

  // ==========================================================================
  // OCR
  // ==========================================================================

  /**
   * Request OCR processing for a PDF
   * Returns extracted text and detected entities
   */
  async requestOCR(fileBase64: string, filename: string): Promise<{
    text: string;
    suggestedTitle?: string;
    suggestedAgency?: Agency;
    detectedPersons?: Array<{ name?: string; description?: string }>;
    detectedVehicles?: Array<{ description?: string; plate?: string }>;
    detectedLocations?: Array<{ address?: string }>;
    confidence: number;
  }> {
    // TODO: Real API call to AWS Textract via backend
    console.log('[API Mock] Requesting OCR for:', filename);

    // Simulate OCR processing
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Mock OCR response
    return {
      text: 'CRIME BULLETIN\n\nWANTED: Suspect in armed robbery at First National Bank.\n\nSuspect is described as male, approximately 6\'0", wearing dark hoodie.\n\nVehicle: Black Honda Accord, CA plate 7ABC123\n\nLast seen heading eastbound on Main Street.\n\nContact Det. Johnson at 555-0123 with any information.',
      suggestedTitle: 'Armed Robbery - First National Bank',
      suggestedAgency: MOCK_AGENCIES[0],
      detectedPersons: [
        { name: 'Unknown', description: 'Male, approximately 6\'0", wearing dark hoodie' },
      ],
      detectedVehicles: [
        { description: 'Black Honda Accord', plate: '7ABC123' },
      ],
      detectedLocations: [
        { address: 'First National Bank, Main Street' },
      ],
      confidence: 0.85,
    };
  },

  // ==========================================================================
  // Queue Management
  // ==========================================================================

  /**
   * Get pending items in user's upload queue
   */
  async getQueue(): Promise<BulletinQueueItem[]> {
    // Queue is managed locally, but sync with server for persistence
    const stored = localStorage.getItem('bltn_upload_queue');
    if (stored) {
      return JSON.parse(stored) as BulletinQueueItem[];
    }
    return [];
  },

  /**
   * Save queue to storage
   */
  async saveQueue(queue: BulletinQueueItem[]): Promise<void> {
    localStorage.setItem('bltn_upload_queue', JSON.stringify(queue));
    // TODO: Sync with server for cross-device persistence
  },

  /**
   * Clear completed/failed items from queue
   */
  async clearCompletedFromQueue(): Promise<void> {
    const queue = await this.getQueue();
    const filtered = queue.filter(item =>
      item.status !== 'completed' && item.status !== 'failed' && item.status !== 'rejected'
    );
    await this.saveQueue(filtered);
  },
};

export default apiService;
