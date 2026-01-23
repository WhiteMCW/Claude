/**
 * Bulletin Detection Service
 *
 * Analyzes emails to detect potential crime bulletins.
 * Uses multiple detection methods with confidence scoring.
 */

import type {
  EmailInfo,
  EmailAttachment,
  DetectionResult,
  DetectionMethod,
  PostFlag,
  Agency,
  UserSettings,
} from '../types';
import { apiService } from './api';
import { authService } from './auth';

// ============================================================================
// Detection Patterns
// ============================================================================

const BULLETIN_FILENAME_PATTERNS = [
  /bulletin/i,
  /alert/i,
  /bolo/i,
  /wanted/i,
  /crime[_\-\s]*(report|alert|bulletin)/i,
  /daily[_\-\s]*(report|bulletin)/i,
  /missing[_\-\s]*person/i,
  /officer[_\-\s]*safety/i,
  /atl/i, // Attempt to Locate
  /lookout/i,
];

const BULLETIN_SUBJECT_PATTERNS = [
  /bulletin/i,
  /alert/i,
  /bolo/i,
  /wanted/i,
  /crime/i,
  /missing/i,
  /armed/i,
  /dangerous/i,
  /lookout/i,
  /atl\b/i,
];

const FLAG_KEYWORDS: Record<PostFlag, RegExp[]> = {
  dangerous: [/dangerous/i, /armed\s*and\s*dangerous/i, /extreme\s*caution/i],
  armed: [/armed/i, /weapon/i, /firearm/i, /gun/i, /knife/i],
  under_surveillance: [/surveillance/i, /monitoring/i, /under\s*watch/i],
  time_sensitive: [/urgent/i, /immediate/i, /time\s*sensitive/i, /asap/i],
  missing_person: [/missing/i, /disappeared/i, /last\s*seen/i],
  wanted: [/wanted/i, /warrant/i, /fugitive/i],
  bolo: [/bolo/i, /be\s*on\s*the\s*lookout/i, /lookout/i, /atl\b/i],
  officer_safety: [/officer\s*safety/i, /caution/i, /approach\s*with\s*care/i],
};

// Common bulletin sender domains
const KNOWN_BULLETIN_DOMAINS = [
  'fbi.gov',
  'dea.gov',
  'usmarshals.gov',
  'atf.gov',
  'ice.gov',
  'secretservice.gov',
  'statepolice',
  'sheriff',
  'police',
  'pd.gov',
  'dps.gov',
];

// ============================================================================
// Detection Service
// ============================================================================

export const detectionService = {
  /**
   * Analyze an email for bulletin content
   */
  async analyzeEmail(email: EmailInfo): Promise<DetectionResult> {
    const results: Array<{ method: DetectionMethod; confidence: number; data?: unknown }> = [];

    // Get user settings for trusted senders
    const settings = await authService.getSettings();

    // 1. Check trusted senders (highest confidence)
    const trustedResult = await this.checkTrustedSender(email, settings);
    if (trustedResult) {
      results.push(trustedResult);
    }

    // 2. Check sender domain
    const domainResult = await this.checkSenderDomain(email);
    if (domainResult) {
      results.push(domainResult);
    }

    // 3. Check filename patterns
    const filenameResult = this.checkFilenamePatterns(email);
    if (filenameResult) {
      results.push(filenameResult);
    }

    // 4. Check subject patterns
    const subjectResult = this.checkSubjectPatterns(email);
    if (subjectResult) {
      results.push(subjectResult);
    }

    // Calculate overall result
    if (results.length === 0) {
      return {
        isBulletin: false,
        confidence: 0,
        method: 'user_flagged',
      };
    }

    // Use the highest confidence result
    const bestResult = results.reduce((a, b) => a.confidence > b.confidence ? a : b);

    // Combine confidence from multiple methods
    const combinedConfidence = Math.min(
      0.99,
      results.reduce((sum, r) => sum + r.confidence * 0.3, bestResult.confidence * 0.7)
    );

    // Detect flags from subject and body
    const suggestedFlags = this.detectFlags(email.subject + ' ' + (email.body || ''));

    // Try to find agency from sender domain
    const suggestedAgency = await this.detectAgency(email);

    // Generate suggested title
    const suggestedTitle = this.generateTitle(email, suggestedFlags);

    return {
      isBulletin: combinedConfidence >= 0.5,
      confidence: combinedConfidence,
      method: bestResult.method,
      suggestedTitle,
      suggestedAgency: suggestedAgency || undefined,
      suggestedFlags: suggestedFlags.length > 0 ? suggestedFlags : undefined,
    };
  },

  /**
   * Check if sender is in user's trusted list
   */
  async checkTrustedSender(
    email: EmailInfo,
    settings: UserSettings
  ): Promise<{ method: DetectionMethod; confidence: number } | null> {
    const senderEmail = email.from.emailAddress.toLowerCase();

    for (const trusted of settings.trustedSenders) {
      if (senderEmail === trusted.toLowerCase() || senderEmail.endsWith('@' + trusted.toLowerCase())) {
        return {
          method: 'sender_match',
          confidence: 0.95,
        };
      }
    }

    return null;
  },

  /**
   * Check if sender domain is a known bulletin source
   */
  async checkSenderDomain(
    email: EmailInfo
  ): Promise<{ method: DetectionMethod; confidence: number; data?: Agency } | null> {
    const senderEmail = email.from.emailAddress.toLowerCase();
    const domain = senderEmail.split('@')[1];

    if (!domain) return null;

    // Check against known bulletin domains
    const isKnownDomain = KNOWN_BULLETIN_DOMAINS.some(d => domain.includes(d));
    if (isKnownDomain) {
      const agency = await apiService.findAgencyByDomain(domain);
      return {
        method: 'sender_match',
        confidence: agency ? 0.85 : 0.7,
        data: agency || undefined,
      };
    }

    // Check if it's a .gov domain (likely government)
    if (domain.endsWith('.gov')) {
      const agency = await apiService.findAgencyByDomain(domain);
      return {
        method: 'sender_match',
        confidence: 0.6,
        data: agency || undefined,
      };
    }

    return null;
  },

  /**
   * Check attachment filenames for bulletin patterns
   */
  checkFilenamePatterns(
    email: EmailInfo
  ): { method: DetectionMethod; confidence: number } | null {
    const bulletinAttachments = email.attachments.filter(att => {
      const filename = att.name.toLowerCase();
      // Only check PDFs and common document types
      if (!this.isBulletinFileType(att.contentType, filename)) {
        return false;
      }
      return BULLETIN_FILENAME_PATTERNS.some(pattern => pattern.test(filename));
    });

    if (bulletinAttachments.length > 0) {
      return {
        method: 'filename_pattern',
        confidence: 0.75 + (bulletinAttachments.length * 0.05),
      };
    }

    return null;
  },

  /**
   * Check email subject for bulletin patterns
   */
  checkSubjectPatterns(
    email: EmailInfo
  ): { method: DetectionMethod; confidence: number } | null {
    const subject = email.subject.toLowerCase();
    const matches = BULLETIN_SUBJECT_PATTERNS.filter(pattern => pattern.test(subject));

    if (matches.length > 0) {
      return {
        method: 'subject_pattern',
        confidence: 0.5 + (matches.length * 0.1),
      };
    }

    return null;
  },

  /**
   * Check if file type is commonly used for bulletins
   */
  isBulletinFileType(contentType: string, filename: string): boolean {
    const bulletinTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/gif',
    ];

    const bulletinExtensions = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.gif'];

    return bulletinTypes.includes(contentType.toLowerCase()) ||
           bulletinExtensions.some(ext => filename.toLowerCase().endsWith(ext));
  },

  /**
   * Detect flags from text content
   */
  detectFlags(text: string): PostFlag[] {
    const flags: PostFlag[] = [];

    for (const [flag, patterns] of Object.entries(FLAG_KEYWORDS)) {
      if (patterns.some(pattern => pattern.test(text))) {
        flags.push(flag as PostFlag);
      }
    }

    return flags;
  },

  /**
   * Detect agency from email
   */
  async detectAgency(email: EmailInfo): Promise<Agency | null> {
    const domain = email.from.emailAddress.split('@')[1];
    if (domain) {
      return apiService.findAgencyByDomain(domain);
    }
    return null;
  },

  /**
   * Generate a suggested title from email
   */
  generateTitle(email: EmailInfo, flags: PostFlag[]): string {
    let title = email.subject;

    // Clean up common prefixes
    title = title.replace(/^(re:|fwd?:|fw:)\s*/gi, '').trim();

    // If subject is generic, try to make it more descriptive
    if (title.length < 10 || /^(bulletin|alert|notice)$/i.test(title)) {
      const flagLabels: Record<PostFlag, string> = {
        dangerous: 'Dangerous',
        armed: 'Armed',
        under_surveillance: 'Surveillance',
        time_sensitive: 'Urgent',
        missing_person: 'Missing Person',
        wanted: 'Wanted',
        bolo: 'BOLO',
        officer_safety: 'Officer Safety',
      };

      if (flags.length > 0) {
        title = flags.map(f => flagLabels[f]).join(' / ') + ' Alert';
      }
    }

    // Truncate if too long
    if (title.length > 100) {
      title = title.substring(0, 97) + '...';
    }

    return title;
  },

  /**
   * Filter attachments to only bulletin-worthy files
   */
  filterBulletinAttachments(attachments: EmailAttachment[]): EmailAttachment[] {
    return attachments.filter(att =>
      this.isBulletinFileType(att.contentType, att.name) && !att.isInline
    );
  },

  /**
   * Should this email be auto-uploaded?
   */
  async shouldAutoUpload(
    email: EmailInfo,
    detection: DetectionResult,
    settings: UserSettings
  ): Promise<boolean> {
    if (!settings.autoUploadEnabled) {
      return false;
    }

    if (detection.confidence < settings.autoUploadConfidenceThreshold) {
      return false;
    }

    // Only auto-upload from trusted senders
    const senderEmail = email.from.emailAddress.toLowerCase();
    const isTrusted = settings.trustedSenders.some(
      trusted => senderEmail === trusted.toLowerCase() ||
                 senderEmail.endsWith('@' + trusted.toLowerCase())
    );

    return isTrusted;
  },
};

export default detectionService;
