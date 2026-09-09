import * as WebBrowser from 'expo-web-browser';

import { BRAND_SLUG } from '@/lib/brand';
import { WEB_URL } from '@/lib/env';

// `openAuthSessionAsync` keeps the browser attached to the app, so dismissing it
// returns control here. How the sheet closed is not evidence that anything was paid,
// so the caller re-reads the session either way.
export async function openCheckout(checkoutPath: string): Promise<void> {
    await WebBrowser.openAuthSessionAsync(
        `${WEB_URL}${checkoutPath}`,
        `${BRAND_SLUG}://platnosc`,
    );
}
