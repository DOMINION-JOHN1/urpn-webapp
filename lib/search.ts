/**
 * Bounded Damerau-Levenshtein distance for matching minor spelling typos.
 */
function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + cost);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

/**
 * Token- and typo-tolerant search across user fields (name, email, phone, address, codes).
 * Every space-separated query token must match at least one field or word token.
 */
export function matchesPersonSearch(
  query: string,
  fields: Array<string | undefined | null>
): boolean {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const normalizedFields = fields
    .map((field) => field?.toLowerCase().trim() ?? '')
    .filter(Boolean);

  if (normalizedFields.length === 0) return false;

  const wordTokens = Array.from(
    new Set(
      normalizedFields.flatMap((field) =>
        field.split(/[^a-z0-9]+/).filter(Boolean)
      )
    )
  );
  const fuzzyCandidates = Array.from(new Set([...normalizedFields, ...wordTokens]));

  return tokens.every((token) => {
    if (normalizedFields.some((field) => field.includes(token))) {
      return true;
    }

    // Only apply fuzzy matching on 4+ character tokens to keep short prefixes crisp.
    if (token.length < 4) return false;

    const maxDistance = token.length >= 8 ? 2 : 1;
    return fuzzyCandidates.some(
      (candidate) =>
        Math.abs(candidate.length - token.length) <= maxDistance &&
        damerauLevenshtein(token, candidate) <= maxDistance
    );
  });
}
