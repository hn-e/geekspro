import crypto from 'node:crypto';
import type { EnquiryRequest, EnquiryResponse, Product } from '@catalogue/shared';
import { NotFoundError } from '../errors.js';
import type { EmailProvider } from '../ports/emailProvider.js';
import type { ProductCatalogProvider } from '../ports/productCatalog.js';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEnquiryEmailContent(
  enquiryId: string,
  product: Product,
  enquiry: EnquiryRequest,
): { subject: string; text: string; html: string } {
  const subject = `[${enquiryId}] Product Enquiry: ${product.title} (${product.sku})`;
  const formattedPrice = `$${product.price.toFixed(2)} ${product.currency}`;
  const phoneLine = enquiry.phone ? enquiry.phone : 'Not provided';
  const notesLine = enquiry.message ? enquiry.message : 'No additional message provided.';

  const text = [
    `New Customer Product Enquiry (${enquiryId})`,
    '===========================================',
    `Product: ${product.title} (ID: #${product.id}, SKU: ${product.sku})`,
    `Category: ${product.category.name}`,
    `Unit Price: ${formattedPrice}`,
    `Requested Quantity: ${enquiry.quantity}`,
    '',
    'Customer Contact Details',
    '------------------------',
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    `Phone: ${phoneLine}`,
    '',
    'Message',
    '-------',
    notesLine,
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #18181b; max-width: 600px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 10px; overflow: hidden;">
      <div style="background: #18181b; color: #fafafa; padding: 20px 24px;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #a1a1aa;">Sales Enquiry &middot; ${escapeHtml(enquiryId)}</p>
        <h2 style="margin: 6px 0 0; font-size: 18px;">${escapeHtml(product.title)}</h2>
      </div>
      <div style="padding: 24px;">
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
          <tr>
            <td style="padding: 6px 0; color: #71717a; width: 140px;">SKU / ID</td>
            <td style="padding: 6px 0; font-weight: 600;">${escapeHtml(product.sku)} (#${product.id})</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #71717a;">Category</td>
            <td style="padding: 6px 0;">${escapeHtml(product.category.name)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #71717a;">Unit Price</td>
            <td style="padding: 6px 0;">${escapeHtml(formattedPrice)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #71717a;">Quantity</td>
            <td style="padding: 6px 0; font-weight: 600;">${enquiry.quantity}</td>
          </tr>
        </table>

        <h3 style="margin: 0 0 10px; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: #52525b;">Customer Details</h3>
        <div style="background: #f4f4f5; border-radius: 8px; padding: 14px 16px; font-size: 14px; margin-bottom: 20px;">
          <p style="margin: 0 0 6px;"><strong>Name:</strong> ${escapeHtml(enquiry.name)}</p>
          <p style="margin: 0 0 6px;"><strong>Email:</strong> ${escapeHtml(enquiry.email)}</p>
          <p style="margin: 0;"><strong>Phone:</strong> ${escapeHtml(phoneLine)}</p>
        </div>

        <h3 style="margin: 0 0 8px; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: #52525b;">Message</h3>
        <p style="margin: 0; font-size: 14px; line-height: 1.5; white-space: pre-wrap;">${escapeHtml(notesLine)}</p>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

export class EnquiryService {
  constructor(
    private readonly catalogProvider: ProductCatalogProvider,
    private readonly emailProvider: EmailProvider,
    private readonly salesInboxEmail: string,
    private readonly fromEmail: string,
  ) {}

  async submitEnquiry(input: EnquiryRequest): Promise<EnquiryResponse> {
    const product = await this.catalogProvider.getProductById(input.productId);
    if (!product) {
      throw new NotFoundError(
        `Cannot submit enquiry: Product #${input.productId} was not found.`,
      );
    }

    const enquiryId = `ENQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const emailContent = buildEnquiryEmailContent(enquiryId, product, input);

    const result = await this.emailProvider.send({
      to: this.salesInboxEmail,
      from: this.fromEmail,
      replyTo: input.email,
      subject: emailContent.subject,
      text: emailContent.text,
      html: emailContent.html,
      productId: product.id,
    });

    return {
      enquiryId,
      productId: product.id,
      productTitle: product.title,
      message: `Thank you, ${input.name}! Your enquiry for "${product.title}" has been received by our sales team.`,
      submittedAt: result.sentAt,
      deliveryMode: result.deliveryMode,
    };
  }
}
