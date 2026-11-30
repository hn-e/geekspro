import nodemailer, { type Transporter } from 'nodemailer';
import { UpstreamError } from '../../domain/errors.js';
import type {
  EmailMessage,
  EmailProvider,
  EmailSendResult,
} from '../../domain/ports/emailProvider.js';

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
}

export class SmtpEmailProvider implements EmailProvider {
  readonly name = 'smtp';
  readonly deliveryMode = 'smtp' as const;

  private readonly transporter: Transporter;

  constructor(config: SmtpConfig, transporter?: Transporter) {
    this.transporter =
      transporter ??
      nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: config.user
          ? {
              user: config.user,
              pass: config.pass ?? '',
            }
          : undefined,
      });
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    try {
      const info = await this.transporter.sendMail({
        from: message.from,
        to: message.to,
        replyTo: message.replyTo,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });

      return {
        id: info.messageId || `smtp_${Date.now()}`,
        deliveryMode: this.deliveryMode,
        sentAt: new Date().toISOString(),
      };
    } catch (error) {
      throw new UpstreamError(
        `Failed to dispatch enquiry email via SMTP: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }
  }
}
