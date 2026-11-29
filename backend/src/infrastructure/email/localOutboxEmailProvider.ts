import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { DispatchedEmail } from '@catalogue/shared';
import type {
  EmailMessage,
  EmailProvider,
  EmailSendResult,
} from '../../domain/ports/emailProvider.js';

export interface LocalOutboxOptions {
  persistFilePath?: string;
  maxStoredEmails?: number;
  quiet?: boolean;
}

export class LocalOutboxEmailProvider implements EmailProvider {
  readonly name = 'local-outbox';
  readonly deliveryMode = 'local-inbox' as const;

  private readonly persistFilePath?: string;
  private readonly maxStoredEmails: number;
  private readonly quiet: boolean;
  private emails: DispatchedEmail[] = [];
  private loadedFromDisk = false;

  constructor(options: LocalOutboxOptions = {}) {
    this.persistFilePath = options.persistFilePath;
    this.maxStoredEmails = options.maxStoredEmails ?? 100;
    this.quiet = options.quiet ?? false;
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    await this.ensureLoaded();

    const id = `msg_${crypto.randomUUID().slice(0, 12)}`;
    const sentAt = new Date().toISOString();

    const record: DispatchedEmail = {
      id,
      to: message.to,
      from: message.from,
      replyTo: message.replyTo,
      subject: message.subject,
      text: message.text,
      html: message.html,
      sentAt,
      productId: message.productId,
    };

    this.emails.unshift(record);
    if (this.emails.length > this.maxStoredEmails) {
      this.emails.length = this.maxStoredEmails;
    }

    await this.persist();

    if (!this.quiet) {
      console.info(
        `[LocalOutbox] Captured email ${id} -> ${message.to} | "${message.subject}"`,
      );
    }

    return {
      id,
      deliveryMode: this.deliveryMode,
      sentAt,
    };
  }

  async listSentEmails(): Promise<DispatchedEmail[]> {
    await this.ensureLoaded();
    return [...this.emails];
  }

  async clearSentEmails(): Promise<void> {
    this.emails = [];
    this.loadedFromDisk = true;
    await this.persist();
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loadedFromDisk || !this.persistFilePath) {
      this.loadedFromDisk = true;
      return;
    }

    this.loadedFromDisk = true;
    try {
      const content = await fs.readFile(this.persistFilePath, 'utf-8');
      const parsed: unknown = JSON.parse(content);
      if (Array.isArray(parsed)) {
        this.emails = parsed as DispatchedEmail[];
      }
    } catch {
      // File may not exist on first run; start with empty inbox.
    }
  }

  private async persist(): Promise<void> {
    if (!this.persistFilePath) return;

    await fs.mkdir(path.dirname(this.persistFilePath), { recursive: true });
    await fs.writeFile(
      this.persistFilePath,
      JSON.stringify(this.emails, null, 2),
      'utf-8',
    );
  }
}
