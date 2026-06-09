/* ──────────────────────────────────────────────
 *  Crave — Product Extraction Engine
 *
 *  Priority stack:
 *    1. JSON-LD Product schema
 *    2. Open Graph tags
 *    3. DOM heuristics (title, image, price pattern)
 *    4. Fallback (page title + favicon)
 * ────────────────────────────────────────────── */

import type { ExtractedProduct } from './types';

/* ── Price Parsing ─────────────────────────── */

const CURRENCY_SYMBOLS: Record<string, string> = {
  $: 'USD',
  '£': 'GBP',
  '€': 'EUR',
  '¥': 'JPY',
  '₹': 'INR',
  '₩': 'KRW',
  'kr': 'SEK',
  R$: 'BRL',
  '₺': 'TRY',
  zł: 'PLN',
};

/** Regex that captures price patterns like $29.99, €12,50, £100 */
const PRICE_RE =
  /(?:USD|GBP|EUR|JPY|INR|PKR|CAD|AUD|NZD|\$|£|€|¥|₹|₩)\s*[\d,]+(?:\.\d{1,2})?|[\d,]+(?:\.\d{1,2})?\s*(?:USD|GBP|EUR|JPY|INR|PKR|CAD|AUD|NZD|\$|£|€|¥|₹|₩)/gi;

function parsePrice(raw: string | null | undefined): { price: number | null; currency: string } {
  if (!raw) return { price: null, currency: 'USD' };

  const cleaned = raw.trim();

  // Detect currency
  let currency = 'USD';
  for (const [symbol, code] of Object.entries(CURRENCY_SYMBOLS)) {
    if (cleaned.includes(symbol)) {
      currency = code;
      break;
    }
  }
  // ISO code detection
  const isoMatch = cleaned.match(/\b(USD|GBP|EUR|JPY|INR|PKR|KRW|SEK|BRL|TRY|PLN|CAD|AUD|NZD)\b/i);
  if (isoMatch) currency = isoMatch[1].toUpperCase();

  // Extract number — handle both 1,234.56 and 1.234,56 formats
  const numStr = cleaned.replace(/[^\d.,]/g, '');
  if (!numStr) return { price: null, currency };

  // If comma is after dot, it's a decimal separator (European)
  const lastComma = numStr.lastIndexOf(',');
  const lastDot = numStr.lastIndexOf('.');

  let normalized: string;
  if (lastComma > lastDot) {
    const commaParts = numStr.split(',');
    const lastPart = commaParts[commaParts.length - 1] ?? '';
    const commaIsThousands =
      lastDot === -1 &&
      commaParts.length > 1 &&
      lastPart.length === 3;

    normalized = commaIsThousands
      ? numStr.replace(/,/g, '')
      : numStr.replace(/\./g, '').replace(',', '.');
  } else {
    // US/UK: 1,234.56
    normalized = numStr.replace(/,/g, '');
  }

  const price = parseFloat(normalized);
  return { price: isNaN(price) ? null : price, currency };
}

/* ── Retailer Detection ────────────────────── */

function getRetailer(url: string): string {
  try {
    const hostname = new URL(url).hostname.replace(/^www\./, '');
    const parts = hostname.split('.');
    if (parts.length >= 3) {
      const secondToLast = parts[parts.length - 2].toLowerCase();
      const commonTlds = ['co', 'com', 'org', 'net', 'gov', 'edu'];
      if (commonTlds.includes(secondToLast)) {
        return parts.slice(0, -2).join('.');
      }
    }
    if (parts.length >= 2) {
      return parts.slice(0, -1).join('.');
    }
    return hostname;
  } catch {
    return 'Unknown';
  }
}

/* ── Image URL Normalization ───────────────── */

function absoluteUrl(url: string | null | undefined, baseUrl: string): string {
  if (!url) return '';
  try {
    return new URL(url, baseUrl).href;
  } catch {
    return '';
  }
}

/* ── 1. JSON-LD Extraction ─────────────────── */

export function extractJsonLd(doc: Document, url: string): ExtractedProduct | null {
  const scripts = doc.querySelectorAll('script[type="application/ld+json"]');

  for (const script of scripts) {
    try {
      let data = JSON.parse(script.textContent || '');

      // Handle @graph arrays
      if (data['@graph']) {
        data = data['@graph'];
      }

      // Flatten to array
      const items: any[] = Array.isArray(data) ? data : [data];

      for (const item of items) {
        if (
          item['@type'] === 'Product' ||
          (Array.isArray(item['@type']) && item['@type'].includes('Product'))
        ) {
          const offer =
            item.offers?.['@type'] === 'AggregateOffer'
              ? item.offers
              : Array.isArray(item.offers)
                ? item.offers[0]
                : item.offers;

          const priceStr =
            offer?.price?.toString() ??
            offer?.lowPrice?.toString() ??
            item.price?.toString() ??
            null;

          const { price, currency: parsedCurrency } = parsePrice(priceStr);

          return {
            name: item.name || '',
            imageUrl: absoluteUrl(
              Array.isArray(item.image)
                ? item.image[0]
                : typeof item.image === 'object'
                  ? item.image?.url
                  : item.image,
              url
            ),
            price,
            currency:
              offer?.priceCurrency || parsedCurrency,
            retailer: getRetailer(url),
            productUrl: url,
          };
        }
      }
    } catch {
      // Invalid JSON — skip this script tag
    }
  }

  return null;
}

/* ── 2. Open Graph Extraction ──────────────── */

function getMeta(doc: Document, property: string): string | null {
  const el =
    doc.querySelector(`meta[property="${property}"]`) ??
    doc.querySelector(`meta[name="${property}"]`);
  return el?.getAttribute('content') ?? null;
}

export function extractOpenGraph(doc: Document, url: string): ExtractedProduct | null {
  const title =
    getMeta(doc, 'og:title') ??
    getMeta(doc, 'twitter:title');

  if (!title) return null;

  const imageUrl = absoluteUrl(
    getMeta(doc, 'og:image') ??
    getMeta(doc, 'twitter:image'),
    url
  );

  const priceRaw =
    getMeta(doc, 'product:price:amount') ??
    getMeta(doc, 'og:price:amount');
  const currencyMeta =
    getMeta(doc, 'product:price:currency') ??
    getMeta(doc, 'og:price:currency');

  const { price, currency: parsedCurrency } = parsePrice(priceRaw);

  return {
    name: title,
    imageUrl,
    price,
    currency: currencyMeta || parsedCurrency,
    retailer: getRetailer(url),
    productUrl: url,
  };
}

function hasJsonLdProduct(doc: Document): boolean {
  return Array.from(doc.querySelectorAll('script[type="application/ld+json"]')).some((script) => {
    try {
      const data = JSON.parse(script.textContent || '');
      const graph = data?.['@graph'] ?? data;
      const items = Array.isArray(graph) ? graph : [graph];
      return items.some((item) => {
        const type = item?.['@type'];
        return type === 'Product' || (Array.isArray(type) && type.includes('Product'));
      });
    } catch {
      return false;
    }
  });
}

function hasProductSignals(doc: Document): boolean {
  const ogType = getMeta(doc, 'og:type')?.toLowerCase() ?? '';
  return Boolean(
    hasJsonLdProduct(doc) ||
      ogType.includes('product') ||
      getMeta(doc, 'product:price:amount') ||
      getMeta(doc, 'product:price:currency') ||
      doc.querySelector('[itemtype*="schema.org/Product"], [typeof~="schema:Product"]') ||
      doc.querySelector('[data-product-id], [data-testid*="product"], form[action*="cart"], button[name="add"], button[id*="add-to-cart" i], button[class*="add-to-cart" i]'),
  );
}

/* ── 3. DOM Heuristic Extraction ───────────── */

export function extractFromDom(doc: Document, url: string): ExtractedProduct {
  // Name: try h1 first, then title
  const h1 = doc.querySelector('h1');
  const name =
    h1?.textContent?.trim() || doc.title?.trim() || 'Untitled Product';

  // Image: find the largest product-like image
  const images = Array.from(doc.querySelectorAll('img'))
    .filter((img) => {
      const src = img.src || '';
      return (
        src &&
        !src.includes('logo') &&
        !src.includes('icon') &&
        !src.includes('sprite') &&
        !src.includes('pixel') &&
        !src.includes('tracking')
      );
    });

  const imageUrl = absoluteUrl(images[0]?.src ?? '', url);

  // Price: scan visible text for price patterns
  let priceResult = { price: null as number | null, currency: 'USD' };

  // Try common price selectors first
  const priceSelectors = [
    '[data-price]',
    '[itemprop="price"]',
    '.price',
    '.product-price',
    '#price',
    '#priceblock_ourprice',
    '#priceblock_dealprice',
    '.a-price .a-offscreen', // Amazon
    '.price-current',
    '.sale-price',
  ];

  for (const sel of priceSelectors) {
    const el = doc.querySelector(sel);
    if (el) {
      const text =
        el.getAttribute('data-price') ||
        el.getAttribute('content') ||
        el.textContent ||
        '';
      const result = parsePrice(text);
      if (result.price !== null) {
        priceResult = result;
        break;
      }
    }
  }

  // Fallback: scan body text for first price match
  if (priceResult.price === null) {
    const bodyText = doc.body?.innerText || '';
    const match = bodyText.match(PRICE_RE);
    if (match) {
      priceResult = parsePrice(match[0]);
    }
  }

  return {
    name,
    imageUrl,
    price: priceResult.price,
    currency: priceResult.currency,
    retailer: getRetailer(url),
    productUrl: url,
  };
}

/* ── Main Extraction Orchestrator ──────────── */

export function extractProduct(doc: Document = document, url: string = window.location.href): ExtractedProduct {
  // 1. JSON-LD (most reliable)
  const jsonld = extractJsonLd(doc, url);
  if (jsonld && jsonld.name) return jsonld;

  // 2. Open Graph
  const og = extractOpenGraph(doc, url);
  if (og && og.name) return og;

  // 3. DOM heuristics (always returns something)
  return extractFromDom(doc, url);
}

export function extractProductCandidate(doc: Document = document, url: string = window.location.href): ExtractedProduct | null {
  const jsonld = extractJsonLd(doc, url);
  if (jsonld && jsonld.name) return jsonld;

  const og = extractOpenGraph(doc, url);
  if (og && og.name && (og.price !== null || hasProductSignals(doc))) return og;

  const dom = extractFromDom(doc, url);
  if (dom.name && (dom.price !== null || hasProductSignals(doc))) return dom;

  return null;
}
