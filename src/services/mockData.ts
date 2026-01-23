/**
 * Mock Data for Standalone Demo Mode
 */

import type { EmailInfo } from '../types';

export const MOCK_EMAILS: EmailInfo[] = [
  {
    id: 'mock_email_001',
    subject: 'BOLO Alert - Armed Robbery Suspect',
    from: {
      emailAddress: 'alerts@statepolice.gov',
      displayName: 'State Police Alerts',
    },
    receivedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    body: 'Be on the lookout for armed robbery suspect last seen fleeing eastbound on Highway 101.',
    attachments: [
      {
        id: 'att_001',
        name: 'BOLO_Armed_Robbery_2024_01_15.pdf',
        contentType: 'application/pdf',
        size: 245000,
        isInline: false,
      },
      {
        id: 'att_002',
        name: 'suspect_photo.jpg',
        contentType: 'image/jpeg',
        size: 89000,
        isInline: false,
      },
    ],
  },
  {
    id: 'mock_email_002',
    subject: 'Daily Crime Bulletin - January 15, 2024',
    from: {
      emailAddress: 'bulletins@metrocity.gov',
      displayName: 'Metro City PD',
    },
    receivedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    body: 'Attached is the daily crime bulletin for your review.',
    attachments: [
      {
        id: 'att_003',
        name: 'Daily_Bulletin_01152024.pdf',
        contentType: 'application/pdf',
        size: 567000,
        isInline: false,
      },
    ],
  },
  {
    id: 'mock_email_003',
    subject: 'Missing Person Alert - Urgent',
    from: {
      emailAddress: 'missing@fbi.gov',
      displayName: 'FBI Missing Persons',
    },
    receivedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    body: 'Critical missing person alert. Please distribute immediately.',
    attachments: [
      {
        id: 'att_004',
        name: 'Missing_Person_Alert_Jane_Doe.pdf',
        contentType: 'application/pdf',
        size: 320000,
        isInline: false,
      },
    ],
  },
  {
    id: 'mock_email_004',
    subject: 'Weekly Team Meeting Notes',
    from: {
      emailAddress: 'john.smith@company.com',
      displayName: 'John Smith',
    },
    receivedAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
    body: 'Here are the notes from our weekly team meeting.',
    attachments: [
      {
        id: 'att_006',
        name: 'meeting_notes.docx',
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        size: 45000,
        isInline: false,
      },
    ],
  },
  {
    id: 'mock_email_005',
    subject: 'Vehicle Theft Alert - County Sheriff',
    from: {
      emailAddress: 'alerts@countysheriff.gov',
      displayName: 'County Sheriff Office',
    },
    receivedAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    body: 'Alert: Multiple vehicle thefts reported in downtown area.',
    attachments: [
      {
        id: 'att_007',
        name: 'Vehicle_Theft_Bulletin.pdf',
        contentType: 'application/pdf',
        size: 198000,
        isInline: false,
      },
    ],
  },
];
