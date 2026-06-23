/* ──────────────────────────────────────────────
 *  Crave — Background Service Worker
 *
 *  Handles:
 *  - SAVE_ITEM messages from popup
 *  - Price re-check requests
 *  - Future: alarms for scheduled price polling
 * ────────────────────────────────────────────── */

import { addItem, getLists, getSettings, updateItemPrice } from '@/src/shared/storage';
import { toAffiliateUrl } from '@/src/shared/affiliate';
import type { ExtractedProduct, WishItem } from '@/src/shared/types';

export default defineBackground(() => {
  console.log('[Crave] Background service worker started', {
    id: browser.runtime.id,
  });

  browser.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
      void browser.tabs.create({ url: browser.runtime.getURL('/onboarding.html') });
    }
    void setupContextMenus();
  });

  void setupContextMenus();

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'crave-save-page' && tab?.id) {
      void saveTabToDefaultList(tab.id);
    }
  });

  // ── Message Handler ─────────────────────────
  browser.runtime.onMessage.addListener(
    (msg: { type: string; data?: any }, _sender, sendResponse) => {
      switch (msg.type) {
        case 'SAVE_ITEM': {
          const { product, listId } = msg.data as {
            product: ExtractedProduct;
            listId: string;
          };
          handleSaveItem(product, listId).then((item) => {
            sendResponse({ success: true, data: item });
          });
          return true; // async
        }

        case 'GET_LISTS': {
          getLists().then((lists) => {
            sendResponse({ success: true, data: lists });
          });
          return true;
        }

        case 'RECHECK_PRICE': {
          const { itemId, url } = msg.data as {
            itemId: string;
            url: string;
          };
          handlePriceRecheck(itemId, url).then((result) => {
            sendResponse(result);
          });
          return true;
        }

        default:
          return false;
      }
    }
  );

  // ── Save Item ───────────────────────────────
  async function handleSaveItem(
    product: ExtractedProduct,
    listId: string
  ): Promise<WishItem> {
    const item = await addItem(product, listId);
    // Attach affiliate URL
    const affiliateUrl = toAffiliateUrl(product.productUrl, true);
    // The item already has affiliateUrl: null, we could update it
    // but for MVP we compute it on the fly from productUrl
    return { ...item, affiliateUrl };
  }

  async function setupContextMenus(): Promise<void> {
    try {
      await browser.contextMenus.removeAll();
      browser.contextMenus.create({
        id: 'crave-save-page',
        title: 'Save to Crave',
        contexts: ['page', 'link', 'image'],
      });
    } catch (err) {
      console.error('[Crave] Failed to set up context menu', err);
    }
  }

  async function saveTabToDefaultList(tabId: number): Promise<void> {
    try {
      const response = await browser.tabs.sendMessage(tabId, { type: 'EXTRACT_PRODUCT_FORCE' });
      if (!response?.success || !response.data?.name) {
        await showBadge(tabId, 'NO');
        return;
      }

      const [lists, settings] = await Promise.all([getLists(), getSettings()]);
      const defaultList =
        lists.find((list) => list.id === settings.defaultListId) ??
        lists[0];

      if (!defaultList) {
        await showBadge(tabId, 'NO');
        return;
      }

      await addItem(response.data, defaultList.id);
      await showBadge(tabId, 'OK');
    } catch (err) {
      console.error('[Crave] Context-menu save failed', err);
      await showBadge(tabId, 'NO');
    }
  }

  async function showBadge(tabId: number, text: string): Promise<void> {
    await browser.action.setBadgeBackgroundColor({
      tabId,
      color: text === 'OK' ? '#2D6A4F' : '#810100',
    });
    await browser.action.setBadgeText({ tabId, text });
    setTimeout(() => {
      void browser.action.setBadgeText({ tabId, text: '' });
    }, 1600);
  }

  // ── Price Re-check ──────────────────────────
  async function handlePriceRecheck(
    itemId: string,
    url: string
  ): Promise<{ success: boolean; newPrice?: number | null }> {
    try {
      // Get the active tab and inject content script to re-extract
      const [tab] = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (!tab?.id) return { success: false };

      // Send extract message to the tab
      const response = await browser.tabs.sendMessage(tab.id, {
        type: 'EXTRACT_PRODUCT',
      });

      if (response?.success && response.data?.price !== undefined) {
        await updateItemPrice(itemId, response.data.price);
        return { success: true, newPrice: response.data.price };
      }

      return { success: false };
    } catch {
      return { success: false };
    }
  }
});
