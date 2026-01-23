/**
 * Settings Component
 *
 * User preferences for the add-in.
 */

import React, { useState } from 'react';
import {
  Input,
  Button,
  Label,
  Switch,
  Slider,
  Card,
  Badge,
  Body1,
  Caption1,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import {
  Add24Regular,
  Delete24Regular,
  Save24Regular,
} from '@fluentui/react-icons';

import type { UserSettings } from '../../types';
import { authService } from '../../services/auth';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  sectionTitle: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase400,
  },
  sectionDescription: {
    color: tokens.colorNeutralForeground2,
    marginBottom: tokens.spacingVerticalS,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  switchField: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: tokens.spacingVerticalS,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusMedium,
  },
  switchLabel: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
  },
  sliderContainer: {
    padding: tokens.spacingVerticalS,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusMedium,
  },
  sliderValue: {
    textAlign: 'right',
    fontWeight: tokens.fontWeightSemibold,
  },
  trustedSendersList: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  trustedSenderItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: tokens.spacingVerticalXS,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusSmall,
  },
  addSenderRow: {
    display: 'flex',
    gap: tokens.spacingHorizontalS,
  },
  addSenderInput: {
    flex: 1,
  },
  actions: {
    display: 'flex',
    gap: tokens.spacingHorizontalS,
    marginTop: tokens.spacingVerticalM,
    paddingTop: tokens.spacingVerticalM,
    borderTop: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  savedMessage: {
    color: tokens.colorPaletteGreenForeground1,
  },
});

interface SettingsProps {
  settings: UserSettings;
  onUpdate: (settings: UserSettings) => void;
  onClose: () => void;
}

const Settings: React.FC<SettingsProps> = ({
  settings,
  onUpdate,
  onClose,
}) => {
  const styles = useStyles();

  const [localSettings, setLocalSettings] = useState<UserSettings>(settings);
  const [newSender, setNewSender] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const updateSetting = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const addTrustedSender = () => {
    if (!newSender.trim()) return;

    const trimmed = newSender.trim().toLowerCase();
    if (!localSettings.trustedSenders.includes(trimmed)) {
      updateSetting('trustedSenders', [...localSettings.trustedSenders, trimmed]);
    }
    setNewSender('');
  };

  const removeTrustedSender = (sender: string) => {
    updateSetting(
      'trustedSenders',
      localSettings.trustedSenders.filter(s => s !== sender)
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await authService.updateSettings(localSettings);
      onUpdate(localSettings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Auto-Upload Settings */}
      <div className={styles.section}>
        <Body1 className={styles.sectionTitle}>Auto-Upload</Body1>
        <Caption1 className={styles.sectionDescription}>
          Configure automatic bulletin uploads from trusted sources
        </Caption1>

        <div className={styles.switchField}>
          <div className={styles.switchLabel}>
            <Body1>Enable Auto-Upload</Body1>
            <Caption1>Automatically upload bulletins from trusted senders</Caption1>
          </div>
          <Switch
            checked={localSettings.autoUploadEnabled}
            onChange={(e, data) => updateSetting('autoUploadEnabled', data.checked)}
          />
        </div>

        {localSettings.autoUploadEnabled && (
          <div className={styles.sliderContainer}>
            <div className={styles.field}>
              <Label>Confidence Threshold</Label>
              <Caption1>
                Only auto-upload when detection confidence is above this level
              </Caption1>
              <Slider
                min={0.5}
                max={1}
                step={0.05}
                value={localSettings.autoUploadConfidenceThreshold}
                onChange={(e, data) =>
                  updateSetting('autoUploadConfidenceThreshold', data.value)
                }
              />
              <div className={styles.sliderValue}>
                {Math.round(localSettings.autoUploadConfidenceThreshold * 100)}%
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Notifications */}
      <div className={styles.section}>
        <Body1 className={styles.sectionTitle}>Notifications</Body1>

        <div className={styles.switchField}>
          <div className={styles.switchLabel}>
            <Body1>Detection Notifications</Body1>
            <Caption1>Show notification when a bulletin is detected</Caption1>
          </div>
          <Switch
            checked={localSettings.notifyOnDetection}
            onChange={(e, data) => updateSetting('notifyOnDetection', data.checked)}
          />
        </div>
      </div>

      {/* Trusted Senders */}
      <div className={styles.section}>
        <Body1 className={styles.sectionTitle}>Trusted Senders</Body1>
        <Caption1 className={styles.sectionDescription}>
          Emails from these addresses will be prioritized for auto-upload
        </Caption1>

        <div className={styles.trustedSendersList}>
          {localSettings.trustedSenders.map(sender => (
            <div key={sender} className={styles.trustedSenderItem}>
              <Badge appearance="outline">{sender}</Badge>
              <Button
                appearance="subtle"
                size="small"
                icon={<Delete24Regular />}
                onClick={() => removeTrustedSender(sender)}
              />
            </div>
          ))}

          {localSettings.trustedSenders.length === 0 && (
            <Caption1>No trusted senders configured</Caption1>
          )}
        </div>

        <div className={styles.addSenderRow}>
          <Input
            className={styles.addSenderInput}
            placeholder="Enter email or domain (e.g., alerts@fbi.gov)"
            value={newSender}
            onChange={(e, data) => setNewSender(data.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                addTrustedSender();
              }
            }}
          />
          <Button
            appearance="secondary"
            icon={<Add24Regular />}
            onClick={addTrustedSender}
            disabled={!newSender.trim()}
          >
            Add
          </Button>
        </div>
      </div>

      {/* Actions */}
      <div className={styles.actions}>
        <Button appearance="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          appearance="primary"
          icon={<Save24Regular />}
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? 'Saving...' : 'Save Settings'}
        </Button>
        {saved && (
          <Caption1 className={styles.savedMessage}>Settings saved!</Caption1>
        )}
      </div>
    </div>
  );
};

export default Settings;
