/* ──────────────────────────────────────────────
 *  Crave — Content Script
 *
 *  Injected on all pages. Listens for EXTRACT_PRODUCT
 *  messages from the background SW and responds with
 *  extracted product data from the current page.
 * ────────────────────────────────────────────── */

import { extractProductCandidate } from '@/src/shared/extractor';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',

  main() {
    // Listen for extraction requests from the background / popup
    browser.runtime.onMessage.addListener(
      (msg: { type: string }, _sender, sendResponse) => {
        if (msg.type === 'EXTRACT_PRODUCT') {
          try {
            const product = extractProductCandidate(document);
            if (product) {
              sendResponse({ success: true, data: product });
            } else {
              sendResponse({ success: false, reason: 'NO_PRODUCT_DETECTED' });
            }
          } catch (err) {
            sendResponse({
              success: false,
              reason: err instanceof Error ? err.message : 'EXTRACTION_FAILED',
            });
          }
        }
        // Return true to indicate async response
        return true;
      }
    );
  },
});
