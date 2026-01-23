/**
 * Bulletin Queue Component
 *
 * Displays list of bulletins pending review/upload.
 */

import React from 'react';
import {
  Card,
  Button,
  Badge,
  Body1,
  Caption1,
  Spinner,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import {
  Edit24Regular,
  Delete24Regular,
  ArrowUpload24Regular,
  Checkmark24Regular,
  Dismiss24Regular,
  Clock24Regular,
  DocumentPdf24Regular,
} from '@fluentui/react-icons';

import type { BulletinQueueItem } from '../../types';
import { apiService } from '../../services/api';
import { loggingService } from '../../services/logging';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  emptyState: {
    padding: tokens.spacingVerticalXXL,
    textAlign: 'center',
    color: tokens.colorNeutralForeground2,
  },
  card: {
    padding: tokens.spacingVerticalS,
  },
  cardContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontWeight: tokens.fontWeightSemibold,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flex: 1,
  },
  statusBadge: {
    flexShrink: 0,
  },
  meta: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground2,
  },
  attachments: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  actions: {
    display: 'flex',
    gap: tokens.spacingHorizontalXS,
    marginTop: tokens.spacingVerticalS,
  },
  pendingCard: {
    borderLeft: `3px solid ${tokens.colorPaletteYellowBorder1}`,
  },
  uploadingCard: {
    borderLeft: `3px solid ${tokens.colorBrandStroke1}`,
  },
  completedCard: {
    borderLeft: `3px solid ${tokens.colorPaletteGreenBorder1}`,
  },
  failedCard: {
    borderLeft: `3px solid ${tokens.colorPaletteRedBorder1}`,
  },
});

interface BulletinQueueProps {
  items: BulletinQueueItem[];
  onEdit: (item: BulletinQueueItem) => void;
  onRemove: (itemId: string) => void;
  onUpload: (item: BulletinQueueItem) => void;
}

const BulletinQueue: React.FC<BulletinQueueProps> = ({
  items,
  onEdit,
  onRemove,
  onUpload,
}) => {
  const styles = useStyles();

  const getStatusBadge = (status: BulletinQueueItem['status']) => {
    switch (status) {
      case 'pending':
        return <Badge appearance="outline" color="warning" icon={<Clock24Regular />}>Pending</Badge>;
      case 'reviewing':
        return <Badge appearance="outline" color="informative">Reviewing</Badge>;
      case 'uploading':
        return <Badge appearance="filled" color="brand"><Spinner size="tiny" /></Badge>;
      case 'completed':
        return <Badge appearance="filled" color="success" icon={<Checkmark24Regular />}>Uploaded</Badge>;
      case 'failed':
        return <Badge appearance="filled" color="danger" icon={<Dismiss24Regular />}>Failed</Badge>;
      case 'rejected':
        return <Badge appearance="outline" color="subtle">Rejected</Badge>;
      default:
        return null;
    }
  };

  const getCardClass = (status: BulletinQueueItem['status']) => {
    switch (status) {
      case 'pending':
      case 'reviewing':
        return styles.pendingCard;
      case 'uploading':
        return styles.uploadingCard;
      case 'completed':
        return styles.completedCard;
      case 'failed':
        return styles.failedCard;
      default:
        return '';
    }
  };

  const handleUpload = async (item: BulletinQueueItem) => {
    // Update status to uploading
    const uploadingItem: BulletinQueueItem = {
      ...item,
      status: 'uploading',
      interactions: [
        ...item.interactions,
        loggingService.logUploadStarted(),
      ],
    };
    onUpload(uploadingItem);

    try {
      // Perform upload
      const response = await apiService.uploadBulletin(
        item.draft,
        uploadingItem.interactions
      );

      // Update status to completed
      const completedItem: BulletinQueueItem = {
        ...uploadingItem,
        status: 'completed',
        uploadedAt: new Date().toISOString(),
        uploadType: loggingService.determineUploadType(uploadingItem.interactions),
        interactions: [
          ...uploadingItem.interactions,
          loggingService.logUploadCompleted(response.postId),
        ],
      };
      onUpload(completedItem);
    } catch (error) {
      // Update status to failed
      const failedItem: BulletinQueueItem = {
        ...uploadingItem,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Upload failed',
        interactions: [
          ...uploadingItem.interactions,
          loggingService.logUploadFailed(error instanceof Error ? error.message : 'Unknown error'),
        ],
      };
      onUpload(failedItem);
    }
  };

  const handleReject = (item: BulletinQueueItem) => {
    const rejectedItem: BulletinQueueItem = {
      ...item,
      status: 'rejected',
      interactions: [
        ...item.interactions,
        loggingService.logUserRejected(),
      ],
    };
    onUpload(rejectedItem);
  };

  // Filter to show only active items
  const activeItems = items.filter(
    item => item.status !== 'rejected'
  ).sort((a, b) => {
    // Sort: pending first, then by created date
    if (a.status === 'pending' && b.status !== 'pending') return -1;
    if (b.status === 'pending' && a.status !== 'pending') return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  if (activeItems.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Body1>No bulletins in queue</Body1>
        <Caption1>Bulletins detected from emails will appear here</Caption1>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {activeItems.map(item => (
        <Card key={item.id} className={`${styles.card} ${getCardClass(item.status)}`}>
          <div className={styles.cardContent}>
            <div className={styles.header}>
              <div className={styles.titleRow}>
                <Body1 className={styles.title}>
                  {item.draft.title || item.emailSubject}
                </Body1>
                <span className={styles.statusBadge}>
                  {getStatusBadge(item.status)}
                </span>
              </div>
            </div>

            <div className={styles.meta}>
              <Caption1>From: {item.emailFrom}</Caption1>
              <span>|</span>
              <div className={styles.attachments}>
                <DocumentPdf24Regular />
                <Caption1>{item.attachments.length} file(s)</Caption1>
              </div>
            </div>

            {item.draft.agencyName && (
              <Caption1>Agency: {item.draft.agencyName}</Caption1>
            )}

            {item.status === 'failed' && item.error && (
              <Caption1 style={{ color: tokens.colorPaletteRedForeground1 }}>
                Error: {item.error}
              </Caption1>
            )}

            {/* Actions for pending items */}
            {(item.status === 'pending' || item.status === 'reviewing') && (
              <div className={styles.actions}>
                <Button
                  appearance="primary"
                  size="small"
                  icon={<ArrowUpload24Regular />}
                  onClick={() => handleUpload(item)}
                >
                  Upload
                </Button>
                <Button
                  appearance="subtle"
                  size="small"
                  icon={<Edit24Regular />}
                  onClick={() => onEdit(item)}
                >
                  Edit
                </Button>
                <Button
                  appearance="subtle"
                  size="small"
                  icon={<Dismiss24Regular />}
                  onClick={() => handleReject(item)}
                >
                  Not a Bulletin
                </Button>
              </div>
            )}

            {/* Retry for failed items */}
            {item.status === 'failed' && (
              <div className={styles.actions}>
                <Button
                  appearance="primary"
                  size="small"
                  icon={<ArrowUpload24Regular />}
                  onClick={() => handleUpload({ ...item, status: 'pending' })}
                >
                  Retry
                </Button>
                <Button
                  appearance="subtle"
                  size="small"
                  icon={<Delete24Regular />}
                  onClick={() => onRemove(item.id)}
                >
                  Remove
                </Button>
              </div>
            )}

            {/* Clear completed items */}
            {item.status === 'completed' && (
              <div className={styles.actions}>
                <Button
                  appearance="subtle"
                  size="small"
                  icon={<Checkmark24Regular />}
                  onClick={() => onRemove(item.id)}
                >
                  Clear
                </Button>
              </div>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
};

export default BulletinQueue;
