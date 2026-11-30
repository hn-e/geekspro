import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-[var(--color-brand)]">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold text-[var(--color-ink)]">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-[var(--color-ink-muted)]">
        The page you are looking for does not exist or may have moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-lg bg-[var(--color-brand)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-brand-hover)]"
      >
        Back to Home
      </Link>
    </div>
  );
}
