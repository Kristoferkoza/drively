import * as WebBrowser from 'expo-web-browser';

import { BRAND_SLUG } from '@/lib/brand';
import { WEB_URL } from '@/lib/env';

// `openAuthSessionAsync` keeps the browser attached to the app, so dismissing
// it returns control here instead of leaving the learner to find Drively in the
// task switcher. How the sheet closed is not evidence that anything was paid,
// only the webhook is, so the caller re-reads the session either way. The
// provider does not redirect to the app scheme today, hence the dismissal path.
export async function openCheckout(checkoutPath: string): Promise<void> {
    await WebBrowser.openAuthSessionAsync(
        `${WEB_URL}${checkoutPath}`,
        `${BRAND_SLUG}://platnosc`,
    );
}
