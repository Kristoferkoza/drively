import 'server-only';

import { chromium } from 'playwright-core';

import { getChromiumExecutablePath } from '@/server/env';

const PAGE_TIMEOUT_MS = 20_000;

/**
 * Renders the panel's own print pages to PDF with the operator's session, so a
 * document keeps exactly one template and exactly the reader's permissions.
 * A page that fails comes back as null and the archive notes it as skipped.
 */
export const renderPrintPages = async ({
    origin,
    cookies,
    paths,
}: {
    origin: string;
    cookies: { name: string; value: string }[];
    paths: string[];
}): Promise<(Uint8Array | null)[]> => {
    // ponytail: one browser per download, a shared warm browser if downloads get frequent.
    const browser = await chromium.launch({
        executablePath: getChromiumExecutablePath(),
    });

    try {
        const context = await browser.newContext();
        await context.addCookies(
            cookies.map(({ name, value }) => ({ name, value, url: origin })),
        );

        return await Promise.all(
            paths.map(async (path): Promise<Uint8Array | null> => {
                const page = await context.newPage();
                try {
                    const response = await page.goto(`${origin}${path}`, {
                        waitUntil: 'networkidle',
                        timeout: PAGE_TIMEOUT_MS,
                    });
                    // A redirect lands on a 200 too, the sign-in page among them.
                    if (
                        !response?.ok() ||
                        new URL(page.url()).pathname !== path
                    )
                        return null;
                    return await page.pdf({
                        format: 'A4',
                        printBackground: true,
                    });
                } catch {
                    return null;
                } finally {
                    await page.close();
                }
            }),
        );
    } finally {
        await browser.close();
    }
};
