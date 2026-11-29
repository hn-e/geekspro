import type { DispatchedEmail } from '@catalogue/shared';

export interface EmailMessage {
  to: string;
  from: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
  productId?: number;
}

export interface EmailSendResult {
  id: string;
  deliveryMode: 'local-inbox' | 'smtp';
  sentAt: string;
}

/**
 * Port for sending outbound emails regardless of provider
 * (local outbox in dev, SMTP / AWS SES in production).
 */
export interface EmailProvider {
  readonly name: string;
  readonly deliveryMode: 'local-inbox' | 'smtp';
  send(message: EmailMessage): Promise<EmailSendResult>;
  listSentEmails?(): Promise<DispatchedEmail[]>;
  clearSentEmails?(): Promise<void>;
}
