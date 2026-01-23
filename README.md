# BLTN Outlook Add-in

Automatically detect and upload crime bulletins from Outlook emails to bltnapp.com.

## Features

- **Bulletin Detection**: Automatically identifies potential bulletins based on sender, subject, filename patterns
- **Smart OCR**: Extract information from PDFs (title, agency, persons, vehicles, locations)
- **Upload Queue**: Review and edit bulletins before uploading
- **Interaction Logging**: Full audit trail for CJIS compliance
- **Auto-Upload**: Configure trusted senders for automatic uploads

## Project Structure

```
bltn-outlook-addin/
├── manifest.xml              # Office add-in manifest
├── package.json
├── tsconfig.json
├── webpack.config.js
├── src/
│   ├── taskpane/
│   │   ├── taskpane.html     # Task pane HTML
│   │   ├── index.tsx         # React entry point
│   │   ├── App.tsx           # Main app component
│   │   └── components/
│   │       ├── Login.tsx
│   │       ├── Header.tsx
│   │       ├── CurrentEmailCard.tsx
│   │       ├── BulletinQueue.tsx
│   │       ├── PostEditor.tsx
│   │       └── Settings.tsx
│   ├── commands/
│   │   ├── commands.html
│   │   └── commands.ts       # Ribbon button handlers
│   ├── services/
│   │   ├── api.ts            # bltnapp.com API client
│   │   ├── auth.ts           # Authentication
│   │   ├── detection.ts      # Bulletin detection logic
│   │   └── logging.ts        # Interaction logging
│   └── types/
│       └── index.ts          # TypeScript types
├── assets/
│   └── icon-*.png            # Add-in icons
└── tests/
```

## Prerequisites

- Node.js 18+
- npm or yarn
- Microsoft 365 account (for testing)
- HTTPS certificate for local development

## Setup

### 1. Install Dependencies

```bash
cd bltn-outlook-addin
npm install
```

### 2. Configure Environment

Create a `.env` file:

```env
# API Configuration
API_BASE_URL=https://api.bltnapp.com/v1

# OAuth Configuration (get from bltnapp.com)
OAUTH_CLIENT_ID=your-client-id
OAUTH_REDIRECT_URI=https://localhost:3000/auth/callback
```

### 3. Generate SSL Certificate (Required for local dev)

Outlook requires HTTPS. Generate a self-signed certificate:

```bash
# Using mkcert (recommended)
brew install mkcert
mkcert -install
mkcert localhost

# Or using OpenSSL
openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 365 -nodes
```

### 4. Start Development Server

```bash
npm run dev
```

The add-in will be available at `https://localhost:3000`

### 5. Sideload the Add-in in Outlook

#### Outlook on the Web:
1. Go to https://outlook.office.com
2. Open any email
3. Click "..." → "Get Add-ins"
4. Click "My add-ins" → "Add a custom add-in" → "Add from file"
5. Upload `manifest.xml`

#### Outlook Desktop (Windows):
1. Open Outlook
2. Go to File → Manage Add-ins
3. Click "+" → "Add from file"
4. Select `manifest.xml`

#### Outlook Desktop (Mac):
1. Open Outlook
2. Go to Tools → Get Add-ins
3. Click "My Add-ins" → "Add a custom add-in"
4. Select `manifest.xml`

## Development

### Available Scripts

```bash
npm run dev        # Start dev server with hot reload
npm run build      # Build for production
npm run build:dev  # Build for development
npm run lint       # Run ESLint
npm run test       # Run tests
```

### Testing with Mock Data

The add-in includes mock implementations for:
- Authentication (mock SSO login)
- API responses (agencies, bulletin upload)
- OCR results

To test with real APIs, update the service files in `src/services/`.

### Debugging

1. In Outlook Web, press F12 to open DevTools
2. In Outlook Desktop, use the "Personality Menu" (person icon) and select "Attach Debugger"

## Production Deployment

### 1. Update manifest.xml

Replace `https://localhost:3000` URLs with your production URLs:
- Task pane URL
- Commands URL
- Icon URLs

### 2. Build

```bash
npm run build
```

### 3. Deploy Static Files

Deploy the `dist/` folder to your hosting (S3 + CloudFront, Azure Blob, etc.)

### 4. Deploy Manifest

Options for deploying to users:

**Microsoft 365 Admin Center (Recommended for enterprise):**
1. Go to admin.microsoft.com
2. Settings → Integrated apps
3. Upload custom app → Office Add-in
4. Upload manifest.xml

**AppSource (Public marketplace):**
1. Submit to Microsoft Partner Center
2. Requires Microsoft review

## API Integration

### Replacing Mock Auth

Update `src/services/auth.ts`:

```typescript
async login(): Promise<AuthState> {
  // Replace with real OAuth flow
  const authUrl = `${CONFIG.authUrl}?client_id=${CONFIG.clientId}&redirect_uri=${CONFIG.redirectUri}&scope=${CONFIG.scopes.join(' ')}&response_type=code`;

  // Handle OAuth popup/redirect
  // Exchange code for tokens
  // Return auth state
}
```

### Replacing Mock API

Update `src/services/api.ts`:

```typescript
async uploadBulletin(post: Partial<BLTNPost>, interactions: InteractionEvent[]): Promise<UploadResponse> {
  const response = await fetch(`${API_BASE_URL}/bulletins`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${authService.getAccessToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...post,
      interactions,
    }),
  });

  return response.json();
}
```

## CJIS Compliance Notes

This add-in is designed for CJIS compliance:

- **Interaction Logging**: All user actions are logged with timestamps
- **Encryption**: Use HTTPS/TLS 1.2+ for all communications
- **Audit Trail**: Upload type (auto/manual/assisted) tracked
- **Access Control**: OAuth with MFA support

Ensure your deployment infrastructure is CJIS-certified (AWS GovCloud, Azure Government).

## Troubleshooting

### Add-in not loading
- Check browser console for errors
- Verify manifest.xml URLs are accessible
- Ensure HTTPS certificate is trusted

### Authentication failing
- Check OAuth configuration
- Verify redirect URI matches exactly
- Check browser popup blocker

### Detection not working
- Verify email has attachments
- Check detection patterns in `detection.ts`
- Review console logs for errors

## License

Proprietary - BLTN

## Support

Contact: support@bltnapp.com
