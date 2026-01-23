/**
 * Post Editor Component
 *
 * Full editor for bulletin/post details.
 * Shows OCR-detected fields that user can confirm/edit.
 */

import React, { useState, useEffect } from 'react';
import {
  Input,
  Textarea,
  Button,
  Label,
  Dropdown,
  Option,
  Checkbox,
  Badge,
  Card,
  Divider,
  Spinner,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import {
  Add24Regular,
  Delete24Regular,
  Save24Regular,
  ArrowUpload24Regular,
  Person24Regular,
  VehicleCar24Regular,
  Location24Regular,
} from '@fluentui/react-icons';

import type {
  BulletinQueueItem,
  BLTNPost,
  Agency,
  PostFlag,
  PersonInfo,
  VehicleInfo,
  LocationInfo,
} from '../../types';
import { apiService } from '../../services/api';
import { loggingService } from '../../services/logging';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  sectionTitle: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase300,
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  flags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalS,
  },
  flagCheckbox: {
    minWidth: '140px',
  },
  itemCard: {
    padding: tokens.spacingVerticalS,
    marginBottom: tokens.spacingVerticalS,
  },
  itemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: tokens.spacingVerticalS,
  },
  itemFields: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: tokens.spacingHorizontalS,
  },
  actions: {
    display: 'flex',
    gap: tokens.spacingHorizontalS,
    marginTop: tokens.spacingVerticalL,
    paddingTop: tokens.spacingVerticalM,
    borderTop: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  ocrBadge: {
    marginLeft: tokens.spacingHorizontalXS,
  },
  addButton: {
    marginTop: tokens.spacingVerticalS,
  },
});

const ALL_FLAGS: { value: PostFlag; label: string; color: 'danger' | 'warning' | 'informative' }[] = [
  { value: 'dangerous', label: 'Dangerous', color: 'danger' },
  { value: 'armed', label: 'Armed', color: 'danger' },
  { value: 'wanted', label: 'Wanted', color: 'warning' },
  { value: 'bolo', label: 'BOLO', color: 'warning' },
  { value: 'missing_person', label: 'Missing Person', color: 'informative' },
  { value: 'time_sensitive', label: 'Time Sensitive', color: 'warning' },
  { value: 'officer_safety', label: 'Officer Safety', color: 'danger' },
  { value: 'under_surveillance', label: 'Under Surveillance', color: 'informative' },
];

interface PostEditorProps {
  item: BulletinQueueItem;
  onSave: (item: BulletinQueueItem) => void;
  onCancel: () => void;
  onUpload: (item: BulletinQueueItem) => void;
}

const PostEditor: React.FC<PostEditorProps> = ({
  item,
  onSave,
  onCancel,
  onUpload,
}) => {
  const styles = useStyles();

  const [draft, setDraft] = useState<Partial<BLTNPost>>(item.draft);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [isLoadingAgencies, setIsLoadingAgencies] = useState(true);
  const [interactions, setInteractions] = useState(item.interactions);

  // Load agencies
  useEffect(() => {
    const loadAgencies = async () => {
      try {
        const result = await apiService.getAgencies();
        setAgencies(result);
      } catch (error) {
        console.error('Failed to load agencies:', error);
      } finally {
        setIsLoadingAgencies(false);
      }
    };
    loadAgencies();
  }, []);

  // Track field changes
  const updateField = <K extends keyof BLTNPost>(
    field: K,
    value: BLTNPost[K],
    oldValue?: BLTNPost[K]
  ) => {
    setDraft(prev => ({ ...prev, [field]: value }));

    // Log interaction
    if (oldValue !== undefined) {
      const event = loggingService.logFieldEdit(
        field as 'title' | 'narrative' | 'agency' | 'flags' | 'persons' | 'vehicles' | 'locations' | 'contact',
        oldValue,
        value
      );
      setInteractions(prev => [...prev, event]);
    }
  };

  const handleSave = () => {
    const updatedItem: BulletinQueueItem = {
      ...item,
      draft,
      interactions,
      status: 'reviewing',
    };
    onSave(updatedItem);
  };

  const handleUpload = async () => {
    const uploadItem: BulletinQueueItem = {
      ...item,
      draft,
      interactions: [...interactions, loggingService.logUploadApproved()],
      status: 'uploading',
    };
    onUpload(uploadItem);
  };

  // Person management
  const addPerson = () => {
    const newPerson: PersonInfo = { role: 'suspect' };
    updateField('persons', [...(draft.persons || []), newPerson]);
  };

  const updatePerson = (index: number, updates: Partial<PersonInfo>) => {
    const persons = [...(draft.persons || [])];
    persons[index] = { ...persons[index], ...updates };
    updateField('persons', persons);
  };

  const removePerson = (index: number) => {
    const persons = [...(draft.persons || [])];
    persons.splice(index, 1);
    updateField('persons', persons);
  };

  // Vehicle management
  const addVehicle = () => {
    const newVehicle: VehicleInfo = {};
    updateField('vehicles', [...(draft.vehicles || []), newVehicle]);
  };

  const updateVehicle = (index: number, updates: Partial<VehicleInfo>) => {
    const vehicles = [...(draft.vehicles || [])];
    vehicles[index] = { ...vehicles[index], ...updates };
    updateField('vehicles', vehicles);
  };

  const removeVehicle = (index: number) => {
    const vehicles = [...(draft.vehicles || [])];
    vehicles.splice(index, 1);
    updateField('vehicles', vehicles);
  };

  // Location management
  const addLocation = () => {
    const newLocation: LocationInfo = {};
    updateField('locations', [...(draft.locations || []), newLocation]);
  };

  const updateLocation = (index: number, updates: Partial<LocationInfo>) => {
    const locations = [...(draft.locations || [])];
    locations[index] = { ...locations[index], ...updates };
    updateField('locations', locations);
  };

  const removeLocation = (index: number) => {
    const locations = [...(draft.locations || [])];
    locations.splice(index, 1);
    updateField('locations', locations);
  };

  return (
    <div className={styles.container}>
      {/* Basic Info */}
      <div className={styles.section}>
        <div className={styles.field}>
          <Label htmlFor="title" weight="semibold">
            Title
            {item.detection.suggestedTitle && (
              <Badge appearance="outline" size="small" className={styles.ocrBadge}>
                OCR detected
              </Badge>
            )}
          </Label>
          <Input
            id="title"
            value={draft.title || ''}
            onChange={(e, data) => updateField('title', data.value, draft.title)}
            placeholder="Enter bulletin title"
          />
        </div>

        <div className={styles.field}>
          <Label htmlFor="narrative" weight="semibold">Narrative</Label>
          <Textarea
            id="narrative"
            value={draft.narrative || ''}
            onChange={(e, data) => updateField('narrative', data.value, draft.narrative)}
            placeholder="Enter bulletin narrative/description"
            rows={4}
          />
        </div>

        <div className={styles.field}>
          <Label htmlFor="agency" weight="semibold">
            Agency
            {item.detection.suggestedAgency && (
              <Badge appearance="outline" size="small" className={styles.ocrBadge}>
                Detected
              </Badge>
            )}
          </Label>
          {isLoadingAgencies ? (
            <Spinner size="tiny" />
          ) : (
            <Dropdown
              id="agency"
              placeholder="Select agency"
              value={draft.agencyName || ''}
              onOptionSelect={(e, data) => {
                const agency = agencies.find(a => a.id === data.optionValue);
                if (agency) {
                  updateField('agencyId', agency.id, draft.agencyId);
                  updateField('agencyName', agency.name, draft.agencyName);
                }
              }}
            >
              {agencies.map(agency => (
                <Option key={agency.id} value={agency.id} text={agency.name}>
                  {agency.name}
                </Option>
              ))}
            </Dropdown>
          )}
        </div>
      </div>

      <Divider />

      {/* Flags */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>Flags</div>
        <div className={styles.flags}>
          {ALL_FLAGS.map(flag => (
            <Checkbox
              key={flag.value}
              className={styles.flagCheckbox}
              label={flag.label}
              checked={draft.flags?.includes(flag.value) || false}
              onChange={(e, data) => {
                const currentFlags = draft.flags || [];
                const newFlags = data.checked
                  ? [...currentFlags, flag.value]
                  : currentFlags.filter(f => f !== flag.value);
                updateField('flags', newFlags, draft.flags);
              }}
            />
          ))}
        </div>
      </div>

      <Divider />

      {/* Persons */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>
          <Person24Regular />
          Persons ({draft.persons?.length || 0})
        </div>

        {draft.persons?.map((person, index) => (
          <Card key={index} className={styles.itemCard}>
            <div className={styles.itemHeader}>
              <Dropdown
                placeholder="Role"
                value={person.role}
                onOptionSelect={(e, data) =>
                  updatePerson(index, { role: data.optionValue as PersonInfo['role'] })
                }
              >
                <Option value="suspect">Suspect</Option>
                <Option value="victim">Victim</Option>
                <Option value="witness">Witness</Option>
                <Option value="missing">Missing</Option>
                <Option value="other">Other</Option>
              </Dropdown>
              <Button
                appearance="subtle"
                icon={<Delete24Regular />}
                onClick={() => removePerson(index)}
              />
            </div>
            <div className={styles.itemFields}>
              <Input
                placeholder="First name"
                value={person.firstName || ''}
                onChange={(e, data) => updatePerson(index, { firstName: data.value })}
              />
              <Input
                placeholder="Last name"
                value={person.lastName || ''}
                onChange={(e, data) => updatePerson(index, { lastName: data.value })}
              />
              <Input
                placeholder="Description"
                value={person.description || ''}
                onChange={(e, data) => updatePerson(index, { description: data.value })}
              />
              <Input
                placeholder="Last known location"
                value={person.lastKnownLocation || ''}
                onChange={(e, data) => updatePerson(index, { lastKnownLocation: data.value })}
              />
            </div>
          </Card>
        ))}

        <Button
          appearance="subtle"
          icon={<Add24Regular />}
          onClick={addPerson}
          className={styles.addButton}
        >
          Add Person
        </Button>
      </div>

      <Divider />

      {/* Vehicles */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>
          <VehicleCar24Regular />
          Vehicles ({draft.vehicles?.length || 0})
        </div>

        {draft.vehicles?.map((vehicle, index) => (
          <Card key={index} className={styles.itemCard}>
            <div className={styles.itemHeader}>
              <span>Vehicle {index + 1}</span>
              <Button
                appearance="subtle"
                icon={<Delete24Regular />}
                onClick={() => removeVehicle(index)}
              />
            </div>
            <div className={styles.itemFields}>
              <Input
                placeholder="Make"
                value={vehicle.make || ''}
                onChange={(e, data) => updateVehicle(index, { make: data.value })}
              />
              <Input
                placeholder="Model"
                value={vehicle.model || ''}
                onChange={(e, data) => updateVehicle(index, { model: data.value })}
              />
              <Input
                placeholder="Color"
                value={vehicle.color || ''}
                onChange={(e, data) => updateVehicle(index, { color: data.value })}
              />
              <Input
                placeholder="License plate"
                value={vehicle.licensePlate || ''}
                onChange={(e, data) => updateVehicle(index, { licensePlate: data.value })}
              />
            </div>
          </Card>
        ))}

        <Button
          appearance="subtle"
          icon={<Add24Regular />}
          onClick={addVehicle}
          className={styles.addButton}
        >
          Add Vehicle
        </Button>
      </div>

      <Divider />

      {/* Locations */}
      <div className={styles.section}>
        <div className={styles.sectionTitle}>
          <Location24Regular />
          Locations ({draft.locations?.length || 0})
        </div>

        {draft.locations?.map((location, index) => (
          <Card key={index} className={styles.itemCard}>
            <div className={styles.itemHeader}>
              <span>Location {index + 1}</span>
              <Button
                appearance="subtle"
                icon={<Delete24Regular />}
                onClick={() => removeLocation(index)}
              />
            </div>
            <div className={styles.itemFields}>
              <Input
                placeholder="Address"
                value={location.address || ''}
                onChange={(e, data) => updateLocation(index, { address: data.value })}
              />
              <Input
                placeholder="City"
                value={location.city || ''}
                onChange={(e, data) => updateLocation(index, { city: data.value })}
              />
              <Input
                placeholder="State"
                value={location.state || ''}
                onChange={(e, data) => updateLocation(index, { state: data.value })}
              />
              <Input
                placeholder="Description"
                value={location.description || ''}
                onChange={(e, data) => updateLocation(index, { description: data.value })}
              />
            </div>
          </Card>
        ))}

        <Button
          appearance="subtle"
          icon={<Add24Regular />}
          onClick={addLocation}
          className={styles.addButton}
        >
          Add Location
        </Button>
      </div>

      {/* Actions */}
      <div className={styles.actions}>
        <Button appearance="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button appearance="secondary" icon={<Save24Regular />} onClick={handleSave}>
          Save Draft
        </Button>
        <Button appearance="primary" icon={<ArrowUpload24Regular />} onClick={handleUpload}>
          Upload to BLTN
        </Button>
      </div>
    </div>
  );
};

export default PostEditor;
