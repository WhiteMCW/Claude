/**
 * BLTN Outlook Add-in Type Definitions
 */

// ============================================================================
// BLTN Post Model (matches bltnapp.com data structure)
// ============================================================================

export interface BLTNPost {
  id?: string;
  title: string;
  narrative: string;
  media: MediaAttachment[];
  locations: LocationInfo[];
  flags: PostFlag[];
  contactInfo: ContactInfo;
  persons: PersonInfo[];
  vehicles: VehicleInfo[];
  agencyId: string;
  agencyName?: string;
  creatorId?: string;
  creatorEmail?: string;
  isGhostUser?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MediaAttachment {
  id?: string;
  filename: string;
  mimeType: string;
  size: number;
  base64Data?: string;
  url?: string;
  extractedText?: string; // OCR text for PDFs
  thumbnailUrl?: string;
}

export interface LocationInfo {
  id?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
}

export type PostFlag =
  | 'dangerous'
  | 'armed'
  | 'under_surveillance'
  | 'time_sensitive'
  | 'missing_person'
  | 'wanted'
  | 'bolo'
  | 'officer_safety';

export interface ContactInfo {
  name?: string;
  badge?: string;
  phone?: string;
  email?: string;
  department?: string;
}

export interface PersonInfo {
  id?: string;
  role: 'suspect' | 'victim' | 'witness' | 'missing' | 'other';
  firstName?: string;
  lastName?: string;
  alias?: string;
  age?: number;
  ageRange?: string;
  gender?: string;
  race?: string;
  height?: string;
  weight?: string;
  hairColor?: string;
  eyeColor?: string;
  distinguishingFeatures?: string;
  lastKnownLocation?: string;
  description?: string;
}

export interface VehicleInfo {
  id?: string;
  make?: string;
  model?: string;
  year?: number;
  color?: string;
  licensePlate?: string;
  licensePlateState?: string;
  vin?: string;
  description?: string;
}

// ============================================================================
// Agency
// ============================================================================

export interface Agency {
  id: string;
  name: string;
  aliases: string[];
  domain?: string;
  state?: string;
  type?: 'police' | 'sheriff' | 'state' | 'federal' | 'other';
}

// ============================================================================
// Detection & Upload
// ============================================================================

export type DetectionMethod =
  | 'sender_match'
  | 'filename_pattern'
  | 'subject_pattern'
  | 'ocr_content'
  | 'user_flagged';

export type UploadType = 'auto' | 'manual' | 'assisted';

export interface DetectionResult {
  isBulletin: boolean;
  confidence: number;
  method: DetectionMethod;
  suggestedTitle?: string;
  suggestedAgency?: Agency;
  suggestedFlags?: PostFlag[];
  suggestedPersons?: Partial<PersonInfo>[];
  suggestedVehicles?: Partial<VehicleInfo>[];
  suggestedLocations?: Partial<LocationInfo>[];
  extractedNarrative?: string;
}

export interface BulletinQueueItem {
  id: string;
  emailId: string;
  emailSubject: string;
  emailFrom: string;
  emailReceivedAt: string;
  attachments: MediaAttachment[];
  detection: DetectionResult;
  draft: Partial<BLTNPost>;
  status: 'pending' | 'reviewing' | 'uploading' | 'completed' | 'failed' | 'rejected';
  uploadType?: UploadType;
  interactions: InteractionEvent[];
  createdAt: string;
  uploadedAt?: string;
  error?: string;
}

// ============================================================================
// Interaction Logging (CJIS Compliance)
// ============================================================================

export type InteractionEventType =
  | 'bulletin_detected'
  | 'user_confirmed_bulletin'
  | 'user_rejected_bulletin'
  | 'user_edited_title'
  | 'user_edited_narrative'
  | 'user_edited_agency'
  | 'user_edited_flags'
  | 'user_edited_persons'
  | 'user_edited_vehicles'
  | 'user_edited_locations'
  | 'user_edited_contact'
  | 'user_added_media'
  | 'user_removed_media'
  | 'user_drag_dropped'
  | 'user_viewed_preview'
  | 'user_approved_upload'
  | 'auto_uploaded'
  | 'user_corrected_ocr'
  | 'upload_started'
  | 'upload_completed'
  | 'upload_failed';

export interface InteractionEvent {
  type: InteractionEventType;
  timestamp: string;
  details?: Record<string, unknown>;
}

// ============================================================================
// User & Settings
// ============================================================================

export interface User {
  id: string;
  email: string;
  name: string;
  agencyId?: string;
  agencyName?: string;
  avatarUrl?: string;
}

export interface UserSettings {
  autoUploadEnabled: boolean;
  autoUploadConfidenceThreshold: number;
  notifyOnDetection: boolean;
  trustedSenders: string[];
  defaultAgencyId?: string;
}

// ============================================================================
// Auth
// ============================================================================

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  expiresAt: number | null;
}

// ============================================================================
// API Responses
// ============================================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface UploadResponse {
  postId: string;
  status: 'processing' | 'completed';
  ocrJobId?: string;
}

// ============================================================================
// Email (from Office.js)
// ============================================================================

export interface EmailInfo {
  id: string;
  subject: string;
  from: {
    emailAddress: string;
    displayName: string;
  };
  receivedAt: string;
  body?: string;
  attachments: EmailAttachment[];
}

export interface EmailAttachment {
  id: string;
  name: string;
  contentType: string;
  size: number;
  isInline: boolean;
}
