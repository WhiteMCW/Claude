/**
 * Current Email Card Component
 *
 * Displays analysis of the currently selected email and
 * allows user to add it to the upload queue.
 */

import React, { useState } from 'react';
import {
  Card,
  CardHeader,
  Button,
  Badge,
  Body1,
  Caption1,
  ProgressBar,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import {
  DocumentPdf24Regular,
  Add24Regular,
  Checkmark24Regular,
  Warning24Regular,
  Info24Regular,
} from '@fluentui/react-icons';

import type {
  EmailInfo,
  DetectionResult,
  BulletinQueueItem,
  UserSettings,
  MediaAttachment,
} from '../../types';
import { loggingService } from '../../services/logging';
import { detectionService } from '../../services/detection';

const useStyles = makeStyles({
  card: {
    backgroundColor: tokens.colorNeutralBackground1,
  },
  cardHighConfidence: {
    borderLeft: `4px solid ${tokens.colorPaletteGreenBorder1}`,
  },
  cardMediumConfidence: {
    borderLeft: `4px solid ${tokens.colorPaletteYellowBorder1}`,
  },
  cardLowConfidence: {
    borderLeft: `4px solid ${tokens.colorNeutralStroke1}`,
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
  },
  headerContent: {
    flex: 1,
    minWidth: 0,
  },
  subject: {
    fontWeight: tokens.fontWeightSemibold,
    marginBottom: tokens.spacingVerticalXS,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  from: {
    color: tokens.colorNeutralForeground2,
  },
  detectionSection: {
    marginTop: tokens.spacingVerticalM,
    padding: tokens.spacingVerticalS,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusMedium,
  },
  detectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    marginBottom: tokens.spacingVerticalS,
  },
  detectionIcon: {
    display: 'flex',
    alignItems: 'center',
  },
  confidenceBar: {
    marginTop: tokens.spacingVerticalXS,
    marginBottom: tokens.spacingVerticalS,
  },
  attachments: {
    marginTop: tokens.spacingVerticalM,
  },
  attachmentList: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    marginTop: tokens.spacingVerticalXS,
  },
  attachmentItem: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    padding: tokens.spacingVerticalXS,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusSmall,
  },
  attachmentName: {
    flex: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  flags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalXS,
    marginTop: tokens.spacingVerticalS,
  },
  actions: {
    marginTop: tokens.spacingVerticalM,
    display: 'flex',
    gap: tokens.spacingHorizontalS,
  },
  suggestion: {
    marginTop: tokens.spacingVerticalS,
    padding: tokens.spacingVerticalS,
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusSmall,
  },
});

interface CurrentEmailCardProps {
  email: EmailInfo;
  detection: DetectionResult | null;
  onAddToQueue: (item: BulletinQueueItem) => void;
  settings: UserSettings;
}

const CurrentEmailCard: React.FC<CurrentEmailCardProps> = ({
  email,
  detection,
  onAddToQueue,
  settings,
}) => {
  const styles = useStyles();
  const [isAdding, setIsAdding] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  const bulletinAttachments = detectionService.filterBulletinAttachments(email.attachments);
  const confidence = detection?.confidence || 0;

  const getConfidenceClass = () => {
    if (confidence >= 0.7) return styles.cardHighConfidence;
    if (confidence >= 0.4) return styles.cardMediumConfidence;
    return styles.cardLowConfidence;
  };

  const getConfidenceLabel = () => {
    if (confidence >= 0.8) return 'High confidence bulletin';
    if (confidence >= 0.5) return 'Likely a bulletin';
    if (confidence >= 0.3) return 'May be a bulletin';
    return 'Not detected as bulletin';
  };

  const getConfidenceIcon = () => {
    if (confidence >= 0.7) return <Checkmark24Regular color={tokens.colorPaletteGreenForeground1} />;
    if (confidence >= 0.4) return <Warning24Regular color={tokens.colorPaletteYellowForeground1} />;
    return <Info24Regular color={tokens.colorNeutralForeground2} />;
  };

  const handleAddToQueue = async () => {
    setIsAdding(true);

    try {
      // Create queue item
      const queueItem: BulletinQueueItem = {
        id: `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        emailId: email.id,
        emailSubject: email.subject,
        emailFrom: email.from.emailAddress,
        emailReceivedAt: email.receivedAt,
        attachments: bulletinAttachments.map(att => ({
          id: att.id,
          filename: att.name,
          mimeType: att.contentType,
          size: att.size,
        })) as MediaAttachment[],
        detection: detection || {
          isBulletin: false,
          confidence: 0,
          method: 'user_flagged',
        },
        draft: {
          title: detection?.suggestedTitle || email.subject,
          narrative: '',
          media: [],
          locations: detection?.suggestedLocations || [],
          flags: detection?.suggestedFlags || [],
          contactInfo: {},
          persons: detection?.suggestedPersons?.map(p => ({ ...p, role: 'suspect' as const })) || [],
          vehicles: detection?.suggestedVehicles || [],
          agencyId: detection?.suggestedAgency?.id || '',
          agencyName: detection?.suggestedAgency?.name,
        },
        status: 'pending',
        interactions: [
          loggingService.logDetection(
            detection?.confidence || 0,
            detection?.method || 'user_flagged',
            email.subject
          ),
        ],
        createdAt: new Date().toISOString(),
      };

      // Add user confirmed event
      queueItem.interactions.push(loggingService.logUserConfirmed());

      onAddToQueue(queueItem);
      setIsAdded(true);

      // Reset after a moment
      setTimeout(() => setIsAdded(false), 2000);
    } catch (error) {
      console.error('Failed to add to queue:', error);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <Card className={`${styles.card} ${getConfidenceClass()}`}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <Body1 className={styles.subject}>{email.subject}</Body1>
          <Caption1 className={styles.from}>
            From: {email.from.displayName} &lt;{email.from.emailAddress}&gt;
          </Caption1>
        </div>
      </div>

      {/* Detection Result */}
      {detection && (
        <div className={styles.detectionSection}>
          <div className={styles.detectionHeader}>
            <span className={styles.detectionIcon}>{getConfidenceIcon()}</span>
            <Body1>{getConfidenceLabel()}</Body1>
          </div>

          <ProgressBar
            value={confidence}
            max={1}
            className={styles.confidenceBar}
            color={confidence >= 0.7 ? 'success' : confidence >= 0.4 ? 'warning' : undefined}
          />

          <Caption1>
            Detection method: {detection.method.replace('_', ' ')} ({Math.round(confidence * 100)}% confidence)
          </Caption1>

          {/* Suggested Flags */}
          {detection.suggestedFlags && detection.suggestedFlags.length > 0 && (
            <div className={styles.flags}>
              {detection.suggestedFlags.map(flag => (
                <Badge
                  key={flag}
                  appearance="outline"
                  color={flag === 'dangerous' || flag === 'armed' ? 'danger' : 'informative'}
                >
                  {flag.replace('_', ' ')}
                </Badge>
              ))}
            </div>
          )}

          {/* Suggested Agency */}
          {detection.suggestedAgency && (
            <div className={styles.suggestion}>
              <Caption1>
                Suggested agency: <strong>{detection.suggestedAgency.name}</strong>
              </Caption1>
            </div>
          )}
        </div>
      )}

      {/* Attachments */}
      {bulletinAttachments.length > 0 && (
        <div className={styles.attachments}>
          <Caption1>{bulletinAttachments.length} attachment(s) detected:</Caption1>
          <div className={styles.attachmentList}>
            {bulletinAttachments.map(att => (
              <div key={att.id} className={styles.attachmentItem}>
                <DocumentPdf24Regular />
                <Caption1 className={styles.attachmentName}>{att.name}</Caption1>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className={styles.actions}>
        <Button
          appearance="primary"
          icon={isAdded ? <Checkmark24Regular /> : <Add24Regular />}
          onClick={handleAddToQueue}
          disabled={isAdding || bulletinAttachments.length === 0}
        >
          {isAdded ? 'Added!' : isAdding ? 'Adding...' : 'Add to Queue'}
        </Button>
      </div>
    </Card>
  );
};

export default CurrentEmailCard;
