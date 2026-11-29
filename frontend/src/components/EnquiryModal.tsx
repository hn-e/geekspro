import {
  EnquiryRequestSchema,
  type EnquiryResponse,
  type Product,
} from '@catalogue/shared';
import { CheckCircle2, Mail, Send, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiClient, ApiClientError } from '../api/client';
import { formatPrice } from '../utils/format';

interface EnquiryModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  onSubmitted?: (response: EnquiryResponse) => void;
  onOpenDevInbox?: () => void;
}

interface FormState {
  name: string;
  email: string;
  phone: string;
  quantity: string;
  message: string;
}

export function EnquiryModal({
  product,
  isOpen,
  onClose,
  onSubmitted,
  onOpenDevInbox,
}: EnquiryModalProps) {
  const [form, setForm] = useState<FormState>({
    name: '',
    email: '',
    phone: '',
    quantity: '1',
    message: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<EnquiryResponse | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setFieldErrors({});
      setSubmitError(null);
    } else {
      setConfirmation(null);
      setForm({ name: '', email: '', phone: '', quantity: '1', message: '' });
    }
  }, [isOpen, product.id]);

  if (!isOpen) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const parsed = EnquiryRequestSchema.safeParse({
      productId: product.id,
      name: form.name,
      email: form.email,
      phone: form.phone,
      quantity: form.quantity,
      message: form.message,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await apiClient.submitEnquiry(parsed.data);
      setConfirmation(result);
      onSubmitted?.(result);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.details) {
          const nextErrors: Record<string, string> = {};
          for (const [key, messages] of Object.entries(error.details)) {
            if (messages[0]) nextErrors[key] = messages[0];
          }
          setFieldErrors(nextErrors);
        }
        setSubmitError(error.message);
      } else {
        setSubmitError('Something went wrong while sending your enquiry. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="enquiry-dialog-title"
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close enquiry dialog"
          className="absolute right-4 top-4 cursor-pointer rounded-lg p-1.5 text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
        >
          <X className="h-5 w-5" />
        </button>

        {confirmation ? (
          <div className="py-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <h2
              id="enquiry-dialog-title"
              className="mt-4 text-2xl font-bold text-[var(--color-ink)]"
            >
              Thank you for your enquiry
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
              {confirmation.message}
            </p>
            <div className="mt-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 text-left text-xs text-[var(--color-ink-muted)]">
              <p>
                <strong className="text-[var(--color-ink)]">Reference:</strong>{' '}
                {confirmation.enquiryId}
              </p>
              <p className="mt-1">
                <strong className="text-[var(--color-ink)]">Product:</strong>{' '}
                {confirmation.productTitle}
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg bg-[var(--color-brand)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-brand-hover)]"
              >
                Continue browsing
              </button>
              {confirmation.deliveryMode === 'local-inbox' && onOpenDevInbox && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDevInbox();
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Inspect email in Dev Inbox
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="pr-8">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brand)]">
                Product Enquiry
              </span>
              <h2
                id="enquiry-dialog-title"
                className="mt-1 text-xl font-bold text-[var(--color-ink)]"
              >
                {product.title}
              </h2>
              <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                {product.sku} &middot; {formatPrice(product.price, product.currency)}
              </p>
            </div>

            {submitError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
              >
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="enquiry-name"
                  className="block text-sm font-medium text-[var(--color-ink)]"
                >
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="enquiry-name"
                  name="name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Alex Taylor"
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-soft)]"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="enquiry-email"
                    className="block text-sm font-medium text-[var(--color-ink)]"
                  >
                    Email Address <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="enquiry-email"
                    name="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="alex@example.com"
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-soft)]"
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enquiry-phone"
                    className="block text-sm font-medium text-[var(--color-ink)]"
                  >
                    Phone (optional)
                  </label>
                  <input
                    id="enquiry-phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+61 400 000 000"
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-soft)]"
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="enquiry-quantity"
                  className="block text-sm font-medium text-[var(--color-ink)]"
                >
                  Quantity
                </label>
                <input
                  id="enquiry-quantity"
                  name="quantity"
                  type="number"
                  min={1}
                  max={999}
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="mt-1 w-32 rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-soft)]"
                />
                {fieldErrors.quantity && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.quantity}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="enquiry-message"
                  className="block text-sm font-medium text-[var(--color-ink)]"
                >
                  Questions or Delivery Notes (optional)
                </label>
                <textarea
                  id="enquiry-message"
                  name="message"
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Ask about availability, sizing, bulk pricing, or delivery timelines..."
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-2 text-sm focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-soft)]"
                />
                {fieldErrors.message && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.message}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--color-brand)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {isSubmitting ? 'Sending...' : 'Submit Enquiry'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
