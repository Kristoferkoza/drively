import * as WebBrowser from 'expo-web-browser';

import { BRAND_SLUG } from '@/lib/brand';
import { WEB_URL } from '@/lib/env';

/**
 * Opens the provider page and waits for the learner to come back.
 *
 * `openAuthSessionAsync` keeps the browser attached to the app, so dismissing
 * it returns control here instead of leaving the learner to find Drively in the
 * task switcher. The return value says how the sheet closed - and that is all
 * it says. **It is not evidence that anything was paid**: only the webhook is
 * (`.claude/rules/security.md`), so the caller re-reads the session from the
 * server either way.
 *
 * The redirect argument is the app's own scheme. The provider page does not
 * redirect to it today, which is why the dismissal path matters: the learner
 * closes the sheet themselves and the app notices immediately.
 */
export async function openCheckout(checkoutPath: string): Promise<void> {
    await WebBrowser.openAuthSessionAsync(
        `${WEB_URL}${checkoutPath}`,
        `${BRAND_SLUG}://platnosc`,
    );
}
