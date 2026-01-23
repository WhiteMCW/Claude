/**
 * Demo Email Selector Component
 *
 * Allows selecting mock emails in demo mode.
 */

import React from 'react';
import {
  Card,
  Radio,
  RadioGroup,
  Body1,
  Caption1,
  Badge,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import {
  Mail24Regular,
  Attach24Regular,
} from '@fluentui/react-icons';

import type { EmailInfo } from '../../types';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  emailCard: {
    padding: tokens.spacingVerticalS,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    ':hover': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },
  },
  emailCardSelected: {
    borderColor: tokens.colorBrandStroke1,
    borderWidth: '2px',
    backgroundColor: tokens.colorBrandBackground2,
  },
  emailContent: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: tokens.spacingHorizontalS,
  },
  emailIcon: {
    color: tokens.colorBrandForeground1,
    marginTop: '2px',
  },
  emailDetails: {
    flex: 1,
    minWidth: 0,
  },
  emailSubject: {
    fontWeight: tokens.fontWeightSemibold,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  emailMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground2,
    marginTop: tokens.spacingVerticalXXS,
  },
  attachmentBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXXS,
  },
  bulletinBadge: {
    marginLeft: 'auto',
  },
});

interface DemoEmailSelectorProps {
  emails: EmailInfo[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}

const DemoEmailSelector: React.FC<DemoEmailSelectorProps> = ({
  emails,
  selectedIndex,
  onSelect,
}) => {
  const styles = useStyles();

  const isBulletinLikely = (email: EmailInfo): boolean => {
    const subject = email.subject.toLowerCase();
    const from = email.from.emailAddress.toLowerCase();
    return (
      subject.includes('bulletin') ||
      subject.includes('alert') ||
      subject.includes('bolo') ||
      subject.includes('missing') ||
      subject.includes('wanted') ||
      from.includes('.gov')
    );
  };

  const formatTime = (isoString: string): string => {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 60) {
      return `${diffMins}m ago`;
    }
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }
    return date.toLocaleDateString();
  };

  return (
    <div className={styles.container}>
      {emails.map((email, index) => (
        <Card
          key={email.id}
          className={`${styles.emailCard} ${index === selectedIndex ? styles.emailCardSelected : ''}`}
          onClick={() => onSelect(index)}
        >
          <div className={styles.emailContent}>
            <Mail24Regular className={styles.emailIcon} />
            <div className={styles.emailDetails}>
              <Body1 className={styles.emailSubject}>{email.subject}</Body1>
              <div className={styles.emailMeta}>
                <Caption1>{email.from.displayName}</Caption1>
                <Caption1>|</Caption1>
                <Caption1>{formatTime(email.receivedAt)}</Caption1>
                {email.attachments.length > 0 && (
                  <>
                    <Caption1>|</Caption1>
                    <span className={styles.attachmentBadge}>
                      <Attach24Regular style={{ width: 14, height: 14 }} />
                      <Caption1>{email.attachments.length}</Caption1>
                    </span>
                  </>
                )}
                {isBulletinLikely(email) && (
                  <Badge
                    appearance="filled"
                    color="success"
                    size="small"
                    className={styles.bulletinBadge}
                  >
                    Likely Bulletin
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default DemoEmailSelector;
