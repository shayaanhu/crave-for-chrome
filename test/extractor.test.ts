import { describe, it, expect } from 'vitest';
import { extractProduct, extractProductCandidate } from '../src/shared/extractor';

describe('Crave Extractor', () => {
  it('extracts product info from JSON-LD schema', () => {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Product",
              "name": "Luxury Vintage Watch",
              "image": "https://example.com/watch.jpg",
              "offers": {
                "@type": "Offer",
                "price": "599.99",
                "priceCurrency": "USD"
              }
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const result = extractProduct(doc, 'https://luxuryretail.com/watch-123');

    expect(result.name).toBe('Luxury Vintage Watch');
    expect(result.imageUrl).toBe('https://example.com/watch.jpg');
    expect(result.price).toBe(599.99);
    expect(result.currency).toBe('USD');
    expect(result.retailer).toBe('luxuryretail');
    expect(result.productUrl).toBe('https://luxuryretail.com/watch-123');
  });

  it('extracts product info from Open Graph tags', () => {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta property="og:title" content="Rose Gold Bracelet" />
          <meta property="og:image" content="/images/bracelet.jpg" />
          <meta property="product:price:amount" content="120.00" />
          <meta property="product:price:currency" content="GBP" />
        </head>
        <body></body>
      </html>
    `;

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const result = extractProduct(doc, 'https://www.jeweler.co.uk/bracelet');

    expect(result.name).toBe('Rose Gold Bracelet');
    expect(result.imageUrl).toBe('https://www.jeweler.co.uk/images/bracelet.jpg');
    expect(result.price).toBe(120.00);
    expect(result.currency).toBe('GBP');
    expect(result.retailer).toBe('jeweler');
    expect(result.productUrl).toBe('https://www.jeweler.co.uk/bracelet');
  });

  it('extracts product info using DOM heuristics when metadata is missing', () => {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Handcrafted Coffee Mug | Artisan Goods</title>
        </head>
        <body>
          <h1>Artisan Coffee Mug</h1>
          <img src="https://example.com/mug.png" alt="Artisan Coffee Mug" />
          <span class="product-price">€24,99</span>
        </body>
      </html>
    `;

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const result = extractProduct(doc, 'https://artisan.com/mug');

    expect(result.name).toBe('Artisan Coffee Mug');
    expect(result.imageUrl).toBe('https://example.com/mug.png');
    expect(result.price).toBe(24.99);
    expect(result.currency).toBe('EUR');
    expect(result.retailer).toBe('artisan');
  });

  it('does not treat a generic app page as a saveable product', () => {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>ChatGPT</title>
          <meta property="og:title" content="ChatGPT" />
        </head>
        <body>
          <h1>ChatGPT</h1>
          <main>Ask anything</main>
        </body>
      </html>
    `;

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const result = extractProductCandidate(doc, 'https://chatgpt.com/');

    expect(result).toBeNull();
  });

  it('extracts PKR prices from product pages', () => {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Gaming Headset</title>
        </head>
        <body>
          <h1>Gaming Headset</h1>
          <button id="add-to-cart">Add to cart</button>
          <span class="product-price">PKR 13,500</span>
        </body>
      </html>
    `;

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const result = extractProductCandidate(doc, 'https://store.example/headset');

    expect(result?.name).toBe('Gaming Headset');
    expect(result?.price).toBe(13500);
    expect(result?.currency).toBe('PKR');
  });
});
