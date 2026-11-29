import type { DispatchedEmail } from '@catalogue/shared';
import { Inbox, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';

interface DevInboxDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onInboxChanged?: (count: number) => void;
}

export function DevInboxDrawer({
  isOpen,
  onClose,
  onInboxChanged,
}: DevInboxDrawerProps) {
  const [emails, setEmails] = useState<DispatchedEmail[]>([]);
  const [salesInboxEmail, setSalesInboxEmail] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    apiClient
      .getDevInbox()
      .then((res) => {
        if (!active) return;
        setEmails(res.emails);
        setSalesInboxEmail(res.salesInboxEmail);
        setSelectedId(res.emails[0]?.id ?? null);
        onInboxChanged?.(res.emails.length);
      })
      .catch(() => {
        // Ignore if dev inbox is disabled.
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, onInboxChanged]);

  if (!isOpen) return null;

  const selectedEmail =
    emails.find((item) => item.id === selectedId) ?? emails[0] ?? null;

  async function handleClear() {
    await apiClient.clearDevInbox();
    setEmails([]);
    setSelectedId(null);
    onInboxChanged?.(0);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Local Sales Inbox"
        className="flex h-full w-full max-w-2xl flex-col bg-[var(--color-surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Inbox className="h-5 w-5 text-[var(--color-brand)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--color-ink)]">
                Dev Sales Inbox
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Zero-config preview for emails sent to{' '}
                <span className="font-medium">{salesInboxEmail || 'sales'}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {emails.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--color-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sales inbox"
              className="cursor-pointer rounded-lg p-1.5 text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="text-sm text-[var(--color-ink-muted)]">Loading inbox...</p>
          ) : emails.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-border)] p-8 text-center">
              <p className="text-sm font-medium text-[var(--color-ink)]">
                No enquiry emails captured yet
              </p>
              <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                Open any product, click Enquire, and submit the form to verify the email payload here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {emails.map((email) => (
                  <button
                    key={email.id}
                    type="button"
                    onClick={() => setSelectedId(email.id)}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      selectedEmail?.id === email.id
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]'
                        : 'border-[var(--color-border)] bg-white text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]'
                    }`}
                  >
                    <div className="max-w-xs truncate font-semibold">
                      {email.subject}
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-75">
                      Reply-To: {email.replyTo || email.from} &middot;{' '}
                      {new Date(email.sentAt).toLocaleTimeString()}
                    </div>
                  </button>
                ))}
              </div>

              {selectedEmail && (
                <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white">
                  <div className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-4 py-3 text-xs text-[var(--color-ink-muted)]">
                    <p>
                      <strong className="text-[var(--color-ink)]">To:</strong>{' '}
                      {selectedEmail.to}
                    </p>
                    <p className="mt-0.5">
                      <strong className="text-[var(--color-ink)]">Reply-To:</strong>{' '}
                      {selectedEmail.replyTo ?? selectedEmail.from}
                    </p>
                    <p className="mt-0.5">
                      <strong className="text-[var(--color-ink)]">Subject:</strong>{' '}
                      {selectedEmail.subject}
                    </p>
                  </div>
                  <iframe
                    title={`Email preview ${selectedEmail.id}`}
                    sandbox=""
                    srcDoc={selectedEmail.html}
                    className="h-96 w-full border-0 bg-white"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
