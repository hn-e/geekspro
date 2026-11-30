import { Star } from 'lucide-react';

interface RatingStarsProps {
  rate: number;
  count: number;
  compact?: boolean;
}

export function RatingStars({ rate, count, compact = false }: RatingStarsProps) {
  return (
    <div
      className="inline-flex items-center gap-1.5 text-sm"
      aria-label={`Rated ${rate} out of 5 from ${count} reviews`}
    >
      <Star
        className="h-4 w-4 fill-[var(--color-accent)] text-[var(--color-accent)]"
        aria-hidden="true"
      />
      <span className="font-semibold text-[var(--color-ink)]">
        {rate.toFixed(1)}
      </span>
      {!compact && (
        <span className="text-[var(--color-ink-muted)]">({count} reviews)</span>
      )}
      {compact && (
        <span className="text-xs text-[var(--color-ink-muted)]">({count})</span>
      )}
    </div>
  );
}
