import 'server-only';

import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { chromium, type BrowserContext } from 'playwright-core';

import { schoolRoutes } from '@/lib/routes';
import { clientAddressHeader } from '@/server/client-address';
import { getChromiumExecutablePath, getInternalWebUrl } from '@/server/env';

import { printableDocuments } from './course-package-archive';
import type { CompletionPackage } from './schemas/completion-package';

type PackageDocument = CompletionPackage['documents'][number];

const PAGE_TIMEOUT_MS = 20_000;

// Four pages at once measured 2.4 times faster than one after another; a bulk
// download of ten courses would otherwise open fifty tabs at once.
const RENDERERS = 4;

const renderPage = async (
    context: BrowserContext,
    origin: string,
    path: string,
): Promise<Uint8Array | null> => {
    const page = await context.newPage();
    try {
        const response = await page.goto(`${origin}${path}`, {
            waitUntil: 'networkidle',
            timeout: PAGE_TIMEOUT_MS,
        });
        // A redirect lands on a 200 too, the sign-in page among them.
        if (!response?.ok() || new URL(page.url()).pathname !== path)
            return null;
        return await page.pdf({ format: 'A4', printBackground: true });
    } catch {
        return null;
    } finally {
        await page.close();
    }
};

/**
 * Renders the panel's own print pages to PDF with the operator's session, so a
 * document keeps exactly one template and exactly the reader's permissions.
 * A page that fails comes back as null and the archive notes it as skipped.
 */
const renderPrintPages = async ({
    origin,
    cookies,
    clientAddress,
    paths,
}: {
    origin: string;
    cookies: { name: string; value: string }[];
    clientAddress: Record<string, string>;
    paths: string[];
}): Promise<(Uint8Array | null)[]> => {
    // ponytail: one browser per download, a shared warm browser if downloads get frequent.
    const browser = await chromium.launch({
        executablePath: getChromiumExecutablePath(),
    });

    try {
        // The print pages log the card read, so they carry the downloader's address,
        // not the one Next would fill in for this browser's own socket.
        const context = await browser.newContext({
            extraHTTPHeaders: clientAddress,
        });
        await context.addCookies(
            cookies.map(({ name, value }) => ({ name, value, url: origin })),
        );

        const queue = [...paths.entries()];
        const rendered = new Map<number, Uint8Array | null>();
        const renderer = async () => {
            for (let item = queue.shift(); item; item = queue.shift()) {
                const [index, path] = item;
                rendered.set(index, await renderPage(context, origin, path));
            }
        };
        await Promise.all(Array.from({ length: RENDERERS }, renderer));

        return paths.map((_, index) => rendered.get(index) ?? null);
    } finally {
        await browser.close();
    }
};

/** Every printable document of these courses, rendered under the reader's session. */
export const renderCourseDocuments = async (
    request: NextRequest,
    schoolSlug: string,
    courses: { uuid: string; documents: PackageDocument[] }[],
) => {
    const pages = courses.flatMap((course) =>
        printableDocuments(course.documents).map((document) => ({
            document,
            path: `${schoolRoutes.student.format({ schoolSlug, courseUuid: course.uuid })}/${document.route}`,
        })),
    );
    const rendered = await renderPrintPages({
        origin: getInternalWebUrl(),
        cookies: request.cookies.getAll(),
        clientAddress: await clientAddressHeader(),
        paths: pages.map(({ path }) => path),
    });

    return new Map(
        pages.map(({ document }, index) => [
            document,
            rendered.at(index) ?? null,
        ]),
    );
};

/** The counts travel as headers so the screen can say what it got. */
export const archiveResponse = (archive: {
    fileName: string;
    body: Uint8Array<ArrayBuffer>;
    documentCount: number;
    failedCount: number;
}) =>
    new NextResponse(archive.body, {
        headers: {
            'Content-Type': 'application/zip',
            'Content-Disposition': `attachment; filename="${archive.fileName}"`,
            'Cache-Control': 'no-store',
            'X-Document-Count': String(archive.documentCount),
            'X-Skipped-Count': String(archive.failedCount),
        },
    });
