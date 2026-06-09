/* ──────────────────────────────────────────────
 *  Crave — Affiliate Link Manager
 *
 *  Detects retailer from URL hostname and returns
 *  an affiliate-wrapped URL. Falls back to Skimlinks
 *  for unrecognized retailers.
 * ────────────────────────────────────────────── */

/* ── Helpers ───────────────────────────────── */

function appendParam(url: string, key: string, value: string): string {
  const u = new URL(url);
  u.searchParams.set(key, value);
  return u.toString();
}

/* ── Retailer-specific affiliate rules ─────── */

/**
 * Map of hostname (without www.) to affiliate URL transformer.
 * Replace PLACEHOLDER tags with real affiliate IDs when ready.
 */
const AFFILIATE_RULES: Record<string, (url: string) => string> = {
  'amazon.com': (url) => appendParam(url, 'tag', 'crave-us-20'),
  'amazon.co.uk': (url) => appendParam(url, 'tag', 'crave-uk-21'),
  'amazon.ca': (url) => appendParam(url, 'tag', 'crave-ca-20'),
  'amazon.de': (url) => appendParam(url, 'tag', 'crave-de-21'),
  'amazon.fr': (url) => appendParam(url, 'tag', 'crave-fr-21'),
  'amazon.in': (url) => appendParam(url, 'tag', 'crave-in-21'),
  'amazon.co.jp': (url) => appendParam(url, 'tag', 'crave-jp-22'),
  // Add more direct partners here as you sign up
};

/* ── Skimlinks catch-all ───────────────────── */

const SKIMLINKS_PUBLISHER_ID = 'PLACEHOLDER_SKIMLINKS_ID';

function toSkimlinksUrl(productUrl: string): string {
  return `https://go.skimresources.com/?id=${SKIMLINKS_PUBLISHER_ID}&url=${encodeURIComponent(productUrl)}`;
}

/* ── Public API ────────────────────────────── */

/**
 * Converts a product URL into an affiliate URL.
 * Returns the original URL if affiliate is disabled.
 */
export function toAffiliateUrl(productUrl: string, affiliateEnabled: boolean = true): string {
  if (!affiliateEnabled) return productUrl;

  try {
    const hostname = new URL(productUrl).hostname.replace(/^www\./, '');
    const transform = AFFILIATE_RULES[hostname];
    if (transform) return transform(productUrl);

    // Skimlinks catch-all for unrecognized retailers
    return toSkimlinksUrl(productUrl);
  } catch {
    return productUrl;
  }
}

/**
 * Checks whether a URL has a direct affiliate partnership.
 */
export function hasDirectPartnership(productUrl: string): boolean {
  try {
    const hostname = new URL(productUrl).hostname.replace(/^www\./, '');
    return hostname in AFFILIATE_RULES;
  } catch {
    return false;
  }
}
