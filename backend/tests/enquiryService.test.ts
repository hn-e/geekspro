import { describe, expect, it } from 'vitest';
import { NotFoundError } from '../src/domain/errors.js';
import { EnquiryService } from '../src/domain/services/enquiryService.js';
import { LocalSeedProductProvider } from '../src/infrastructure/catalog/localSeedProvider.js';
import { LocalOutboxEmailProvider } from '../src/infrastructure/email/localOutboxEmailProvider.js';

describe('EnquiryService', () => {
  it('sends formatted email to sales inbox and escapes HTML in user inputs', async () => {
    const catalog = new LocalSeedProductProvider();
    const outbox = new LocalOutboxEmailProvider({ quiet: true });
    const service = new EnquiryService(
      catalog,
      outbox,
      'sales@meridian.test',
      'noreply@meridian.test',
    );

    const response = await service.submitEnquiry({
      productId: 3,
      name: 'Sam <script>alert(1)</script>',
      email: 'sam@example.com',
      phone: '+61 400 123 456',
      quantity: 2,
      message: 'Need <b>urgent</b> quote',
    });

    expect(response.enquiryId).toMatch(/^ENQ-/);
    expect(response.productId).toBe(3);
    expect(response.message).toContain('Thank you');
    expect(response.deliveryMode).toBe('local-inbox');

    const sent = await outbox.listSentEmails();
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('sales@meridian.test');
    expect(sent[0].replyTo).toBe('sam@example.com');
    expect(sent[0].subject).toContain('Mens Cotton Jacket');
    expect(sent[0].html).not.toContain('<script>');
    expect(sent[0].html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(sent[0].html).toContain('&lt;b&gt;urgent&lt;/b&gt;');
  });

  it('throws NotFoundError when enquiring about a non-existent product', async () => {
    const catalog = new LocalSeedProductProvider();
    const outbox = new LocalOutboxEmailProvider({ quiet: true });
    const service = new EnquiryService(
      catalog,
      outbox,
      'sales@meridian.test',
      'noreply@meridian.test',
    );

    await expect(
      service.submitEnquiry({
        productId: 99999,
        name: 'Sam',
        email: 'sam@example.com',
        quantity: 1,
      }),
    ).rejects.toThrow(NotFoundError);
  });
});
