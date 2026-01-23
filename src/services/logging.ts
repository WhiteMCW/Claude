/**
 * Interaction Logging Service
 *
 * Tracks all user interactions with bulletins for:
 * - CJIS compliance (audit trail)
 * - Analytics (improving detection)
 * - Determining upload type (auto/manual/assisted)
 */

import type { InteractionEvent, InteractionEventType, UploadType } from '../types';

// ============================================================================
// Logging Service
// ============================================================================

export const loggingService = {
  /**
   * Create a new interaction event
   */
  createEvent(
    type: InteractionEventType,
    details?: Record<string, unknown>
  ): InteractionEvent {
    return {
      type,
      timestamp: new Date().toISOString(),
      details,
    };
  },

  /**
   * Log bulletin detection
   */
  logDetection(
    confidence: number,
    method: string,
    emailSubject: string
  ): InteractionEvent {
    return this.createEvent('bulletin_detected', {
      confidence,
      method,
      emailSubject,
    });
  },

  /**
   * Log user confirmation
   */
  logUserConfirmed(): InteractionEvent {
    return this.createEvent('user_confirmed_bulletin');
  },

  /**
   * Log user rejection
   */
  logUserRejected(reason?: string): InteractionEvent {
    return this.createEvent('user_rejected_bulletin', { reason });
  },

  /**
   * Log field edit
   */
  logFieldEdit(
    field: 'title' | 'narrative' | 'agency' | 'flags' | 'persons' | 'vehicles' | 'locations' | 'contact',
    oldValue: unknown,
    newValue: unknown
  ): InteractionEvent {
    const eventTypeMap: Record<string, InteractionEventType> = {
      title: 'user_edited_title',
      narrative: 'user_edited_narrative',
      agency: 'user_edited_agency',
      flags: 'user_edited_flags',
      persons: 'user_edited_persons',
      vehicles: 'user_edited_vehicles',
      locations: 'user_edited_locations',
      contact: 'user_edited_contact',
    };

    return this.createEvent(eventTypeMap[field], {
      field,
      oldValue,
      newValue,
    });
  },

  /**
   * Log media added
   */
  logMediaAdded(filename: string, source: 'attachment' | 'drag_drop' | 'browse'): InteractionEvent {
    return this.createEvent('user_added_media', { filename, source });
  },

  /**
   * Log media removed
   */
  logMediaRemoved(filename: string): InteractionEvent {
    return this.createEvent('user_removed_media', { filename });
  },

  /**
   * Log drag and drop
   */
  logDragDrop(filenames: string[]): InteractionEvent {
    return this.createEvent('user_drag_dropped', { filenames });
  },

  /**
   * Log preview viewed
   */
  logPreviewViewed(mediaFilename: string): InteractionEvent {
    return this.createEvent('user_viewed_preview', { mediaFilename });
  },

  /**
   * Log upload approval
   */
  logUploadApproved(): InteractionEvent {
    return this.createEvent('user_approved_upload');
  },

  /**
   * Log auto upload
   */
  logAutoUpload(reason: string): InteractionEvent {
    return this.createEvent('auto_uploaded', { reason });
  },

  /**
   * Log OCR correction
   */
  logOCRCorrection(field: string, original: string, corrected: string): InteractionEvent {
    return this.createEvent('user_corrected_ocr', {
      field,
      original,
      corrected,
    });
  },

  /**
   * Log upload started
   */
  logUploadStarted(): InteractionEvent {
    return this.createEvent('upload_started');
  },

  /**
   * Log upload completed
   */
  logUploadCompleted(postId: string): InteractionEvent {
    return this.createEvent('upload_completed', { postId });
  },

  /**
   * Log upload failed
   */
  logUploadFailed(error: string): InteractionEvent {
    return this.createEvent('upload_failed', { error });
  },

  /**
   * Determine upload type based on interactions
   */
  determineUploadType(interactions: InteractionEvent[]): UploadType {
    const eventTypes = interactions.map(e => e.type);

    // Check for auto upload
    if (eventTypes.includes('auto_uploaded')) {
      return 'auto';
    }

    // Check for user edits (assisted)
    const editEvents: InteractionEventType[] = [
      'user_edited_title',
      'user_edited_narrative',
      'user_edited_agency',
      'user_edited_flags',
      'user_edited_persons',
      'user_edited_vehicles',
      'user_edited_locations',
      'user_edited_contact',
      'user_corrected_ocr',
      'user_added_media',
      'user_removed_media',
    ];

    const hasEdits = eventTypes.some(t => editEvents.includes(t));
    const hasConfirmation = eventTypes.includes('user_confirmed_bulletin');

    if (hasEdits || hasConfirmation) {
      return 'assisted';
    }

    // Manual if user dragged/dropped or explicitly uploaded without detection
    if (eventTypes.includes('user_drag_dropped') || eventTypes.includes('user_approved_upload')) {
      return 'manual';
    }

    // Default to assisted if there's any user interaction
    return 'assisted';
  },

  /**
   * Get summary of interactions for analytics
   */
  summarizeInteractions(interactions: InteractionEvent[]): {
    uploadType: UploadType;
    totalInteractions: number;
    editCount: number;
    timeFromDetectionToUpload?: number;
    wasConfirmed: boolean;
    wasEdited: boolean;
  } {
    const uploadType = this.determineUploadType(interactions);

    const editEvents: InteractionEventType[] = [
      'user_edited_title',
      'user_edited_narrative',
      'user_edited_agency',
      'user_edited_flags',
      'user_edited_persons',
      'user_edited_vehicles',
      'user_edited_locations',
      'user_edited_contact',
      'user_corrected_ocr',
    ];

    const editCount = interactions.filter(e => editEvents.includes(e.type)).length;

    const detectionEvent = interactions.find(e => e.type === 'bulletin_detected');
    const uploadEvent = interactions.find(e => e.type === 'upload_completed' || e.type === 'upload_started');

    let timeFromDetectionToUpload: number | undefined;
    if (detectionEvent && uploadEvent) {
      timeFromDetectionToUpload = new Date(uploadEvent.timestamp).getTime() -
                                   new Date(detectionEvent.timestamp).getTime();
    }

    return {
      uploadType,
      totalInteractions: interactions.length,
      editCount,
      timeFromDetectionToUpload,
      wasConfirmed: interactions.some(e => e.type === 'user_confirmed_bulletin'),
      wasEdited: editCount > 0,
    };
  },
};

export default loggingService;
