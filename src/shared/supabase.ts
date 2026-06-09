import { createClient } from '@supabase/supabase-js';

// WXT automatically loads variables starting with WXT_ from the environment or .env
const supabaseUrl = import.meta.env.WXT_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.WXT_SUPABASE_ANON_KEY || '';

export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Pushes a snapshot of the list to Supabase.
 */
export async function pushSharedList(shareToken: string, listName: string, items: any[]): Promise<boolean> {
  if (!supabase) {
    console.warn('[Crave] Supabase client not initialized. Check your WXT_SUPABASE_URL and WXT_SUPABASE_ANON_KEY.');
    return false;
  }

  try {
    const { error } = await supabase
      .from('shared_lists')
      .upsert({
        share_token: shareToken,
        list_data: { name: listName, items },
        updated_at: new Date().toISOString(),
      });

    if (error) {
      console.error('[Crave] Error pushing shared list to Supabase:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Crave] Exception pushing shared list:', err);
    return false;
  }
}

/**
 * Fetches a shared list snapshot by its token.
 */
export async function getSharedList(shareToken: string): Promise<{ name: string; items: any[] } | null> {
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('shared_lists')
      .select('list_data')
      .eq('share_token', shareToken)
      .maybeSingle();

    if (error || !data) {
      console.error('[Crave] Error fetching shared list:', error);
      return null;
    }

    return data.list_data as { name: string; items: any[] };
  } catch (err) {
    console.error('[Crave] Exception fetching shared list:', err);
    return null;
  }
}

/**
 * Claims an item.
 */
export async function claimItem(shareToken: string, itemId: string): Promise<boolean> {
  if (!supabase) return false;

  try {
    const { error } = await supabase
      .from('claims')
      .insert({
        share_token: shareToken,
        item_id: itemId,
        claimed_at: new Date().toISOString(),
      });

    if (error) {
      console.error('[Crave] Error claiming item:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Crave] Exception claiming item:', err);
    return false;
  }
}

/**
 * Unclaims an item.
 */
export async function unclaimItem(shareToken: string, itemId: string): Promise<boolean> {
  if (!supabase) return false;

  try {
    const { error } = await supabase
      .from('claims')
      .delete()
      .eq('share_token', shareToken)
      .eq('item_id', itemId);

    if (error) {
      console.error('[Crave] Error unclaiming item:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Crave] Exception unclaiming item:', err);
    return false;
  }
}

/**
 * Fetches claimed item IDs for a shared list.
 */
export async function getClaims(shareToken: string): Promise<string[]> {
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('claims')
      .select('item_id')
      .eq('share_token', shareToken);

    if (error || !data) {
      console.error('[Crave] Error fetching claims:', error);
      return [];
    }

    return data.map((c: any) => c.item_id as string);
  } catch (err) {
    console.error('[Crave] Exception fetching claims:', err);
    return [];
  }
}
