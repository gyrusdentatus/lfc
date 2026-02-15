/**
 * Parse duration strings like "1h", "24h", "7d" into { from, to } ISO timestamps.
 * ISO strings pass through as-is.
 */

const DURATION_RE = /^(\d+)(m|h|d|w)$/;

export function parseLast(duration: string): { from: string; to: string } {
  const match = duration.match(DURATION_RE);
  if (!match) {
    throw new Error(
      `Invalid duration "${duration}". Use format like: 30m, 1h, 24h, 7d, 2w`
    );
  }

  const amount = parseInt(match[1], 10);
  const unit = match[2];

  const now = new Date();
  const from = new Date(now);

  switch (unit) {
    case "m":
      from.setMinutes(from.getMinutes() - amount);
      break;
    case "h":
      from.setHours(from.getHours() - amount);
      break;
    case "d":
      from.setDate(from.getDate() - amount);
      break;
    case "w":
      from.setDate(from.getDate() - amount * 7);
      break;
  }

  return {
    from: from.toISOString(),
    to: now.toISOString(),
  };
}

/**
 * Resolve --last / --from / --to into { fromTimestamp, toTimestamp } query params.
 * Returns undefined values for params that aren't set.
 */
export function resolveTimeRange(opts: {
  last?: string;
  from?: string;
  to?: string;
}): { fromTimestamp?: string; toTimestamp?: string } {
  if (opts.last) {
    const { from, to } = parseLast(opts.last);
    return { fromTimestamp: from, toTimestamp: to };
  }

  return {
    fromTimestamp: opts.from,
    toTimestamp: opts.to,
  };
}
