/**
 * Outlook Ribbon Command Handlers
 *
 * These functions are called when users click ribbon buttons.
 */

/* global Office */

Office.onReady(() => {
  // Register command handlers
  Office.actions.associate('quickUpload', quickUpload);
});

/**
 * Quick Upload command
 * Attempts to detect and upload bulletins from current email without opening task pane
 */
async function quickUpload(event: Office.AddinCommands.Event): Promise<void> {
  try {
    const item = Office.context.mailbox.item;

    if (!item) {
      showNotification('Error', 'No email selected');
      event.completed();
      return;
    }

    // Check for attachments
    const attachments = item.attachments;
    if (!attachments || attachments.length === 0) {
      showNotification('No Attachments', 'This email has no attachments to upload.');
      event.completed();
      return;
    }

    // Check for PDF attachments
    const pdfAttachments = attachments.filter(
      (att: Office.AttachmentDetails) =>
        att.contentType === 'application/pdf' ||
        att.name.toLowerCase().endsWith('.pdf')
    );

    if (pdfAttachments.length === 0) {
      showNotification('No PDFs Found', 'No PDF attachments found. Open BLTN Uploader for more options.');
      event.completed();
      return;
    }

    // Notify user
    showNotification(
      'Bulletin Detected',
      `Found ${pdfAttachments.length} PDF(s). Open BLTN Uploader to review and upload.`
    );

    event.completed();
  } catch (error) {
    console.error('Quick upload error:', error);
    showNotification('Error', 'Failed to process email. Please try again.');
    event.completed();
  }
}

/**
 * Show notification to user
 */
function showNotification(title: string, message: string): void {
  if (Office.context.mailbox.item) {
    Office.context.mailbox.item.notificationMessages.addAsync('bltn-notification', {
      type: Office.MailboxEnums.ItemNotificationMessageType.InformationalMessage,
      message: `${title}: ${message}`,
      icon: 'icon-16',
      persistent: false,
    });
  }
}

// Make functions available globally for Office.js
(globalThis as unknown as Record<string, unknown>).quickUpload = quickUpload;
