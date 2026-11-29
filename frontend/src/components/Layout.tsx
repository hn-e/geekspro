import type { CategorySummary } from '@catalogue/shared';
import { Compass, Inbox } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { DevInboxDrawer } from './DevInboxDrawer';
import { SearchBar } from './SearchBar';

interface StorefrontContextValue {
  categories: CategorySummary[];
  devInboxEnabled: boolean;
  openDevInbox: () => void;
  refreshInboxCount: () => void;
}

const StorefrontContext = createContext<StorefrontContextValue>({
  categories: [],
  devInboxEnabled: false,
  openDevInbox: () => undefined,
  refreshInboxCount: () => undefined,
});

export function useStorefront() {
  return useContext(StorefrontContext);
}

export function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSearchQuery = searchParams.get('q') ?? '';

  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [devInboxEnabled, setDevInboxEnabled] = useState(false);
  const [inboxCount, setInboxCount] = useState(0);
  const [inboxOpen, setInboxOpen] = useState(false);

  const refreshInboxCount = useCallback(() => {
    apiClient
      .getDevInbox()
      .then((res) => setInboxCount(res.emails.length))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let mounted = true;
    apiClient
      .getCategories()
      .then((res) => {
        if (mounted) setCategories(res.categories);
      })
      .catch(() => undefined);

    apiClient
      .getHealth()
      .then((res) => {
        if (!mounted) return;
        setDevInboxEnabled(res.devInboxEnabled);
        if (res.devInboxEnabled) {
          refreshInboxCount();
        }
      })
      .catch(() => undefined);

    return () => {
      mounted = false;
    };
  }, [refreshInboxCount]);

  function handleSearch(term: string) {
    if (!term) {
      navigate('/search');
      return;
    }
    navigate(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <StorefrontContext.Provider
      value={{
        categories,
        devInboxEnabled,
        openDevInbox: () => setInboxOpen(true),
        refreshInboxCount,
      }}
    >
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-sm">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-3 py-3.5 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center justify-between gap-4">
                <Link
                  to="/"
                  className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--color-ink)]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-brand)] text-white">
                    <Compass className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <span>Meridian Catalogue</span>
                </Link>

                {devInboxEnabled && (
                  <button
                    type="button"
                    onClick={() => setInboxOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--color-ink)] hover:border-zinc-300 md:hidden"
                  >
                    <Inbox className="h-3.5 w-3.5 text-[var(--color-brand)]" />
                    <span>Inbox ({inboxCount})</span>
                  </button>
                )}
              </div>

              <div className="flex flex-1 items-center justify-end gap-3">
                <SearchBar
                  initialQuery={initialSearchQuery}
                  onSearch={handleSearch}
                />
                {devInboxEnabled && (
                  <button
                    type="button"
                    onClick={() => setInboxOpen(true)}
                    className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-zinc-300 md:inline-flex"
                    title="View captured enquiry emails in local dev inbox"
                  >
                    <Inbox className="h-4 w-4 text-[var(--color-brand)]" />
                    <span>Sales Inbox</span>
                    {inboxCount > 0 && (
                      <span className="rounded-full bg-[var(--color-brand)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {inboxCount}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>

            {categories.length > 0 && (
              <nav
                aria-label="Product categories"
                className="flex items-center gap-1 overflow-x-auto border-t border-[var(--color-border)]/70 py-2 text-sm"
              >
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `shrink-0 rounded-md px-3 py-1.5 font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)]'
                        : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]'
                    }`
                  }
                >
                  Featured
                </NavLink>
                {categories.map((category) => (
                  <NavLink
                    key={category.slug}
                    to={`/category/${category.slug}`}
                    className={({ isActive }) =>
                      `shrink-0 rounded-md px-3 py-1.5 font-medium transition-colors ${
                        isActive
                          ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)]'
                          : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]'
                      }`
                    }
                  >
                    {category.name}
                  </NavLink>
                ))}
              </nav>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>

        <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-[var(--color-ink-muted)] sm:flex-row sm:items-center sm:px-6">
            <p>
              Meridian Catalogue &middot; Extensible Product Catalogue MVP
            </p>
            <p>
              All product data served via backend API &middot; Enquiries routed to sales inbox
            </p>
          </div>
        </footer>
      </div>

      <DevInboxDrawer
        isOpen={inboxOpen}
        onClose={() => setInboxOpen(false)}
        onInboxChanged={setInboxCount}
      />
    </StorefrontContext.Provider>
  );
}
