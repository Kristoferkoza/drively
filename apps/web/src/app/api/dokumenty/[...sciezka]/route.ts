import { NextResponse } from 'next/server';

import { attachmentApiPath } from '@/lib/documents/attachment-href';
import { api } from '@/server/api';

export const dynamic = 'force-dynamic';

/**
 * Hands a document scan to the browser, after the API has checked the caller.
 *
 * A scan is not served from `/media/` any more: it lives outside MEDIA_ROOT and
 * leaves the backend only through an endpoint that resolves the membership first
 * (the audit of 2026-08-07 downloaded a named student's medical certificate with
 * no credentials at all). That endpoint wants a bearer token, and a browser
 * cannot attach one, because the web keeps it in an httpOnly cookie. So the link
 * in the panel points here, and this hands the request on with the token.
 *
 * No permission logic lives in this file, deliberately. Whatever the backend
 * answers - 403 naming the missing permission, 404 for a school that is not
 * yours - is passed through unchanged. A second copy of an authorization rule is
 * a second chance to get it wrong.
 */
export const GET = async (
    _request: Request,
    { params }: { params: Promise<{ sciezka: string[] }> },
) => {
    const { sciezka } = await params;
    const apiPath = attachmentApiPath(sciezka);
    if (!apiPath) {
        // Not one of the two known address shapes, so nothing is forwarded.
        return NextResponse.json(
            { detail: 'Nie znaleziono pliku.' },
            { status: 404 },
        );
    }

    const response = await api.get(apiPath);
    if (!response.ok || !response.body) {
        return NextResponse.json(
            { detail: 'Nie udało się otworzyć pliku.' },
            { status: response.status },
        );
    }

    // Streamed rather than buffered: a scan can be several megabytes and there is
    // no reason for it to sit in this process's memory on the way through.
    return new NextResponse(response.body, {
        status: 200,
        headers: {
            'content-type':
                response.headers.get('content-type') ??
                'application/octet-stream',
            // The backend already decided the filename from what the uploader
            // sent; passing its disposition through keeps one source of truth.
            ...(response.headers.get('content-disposition')
                ? {
                      'content-disposition': response.headers.get(
                          'content-disposition',
                      ) as string,
                  }
                : {}),
            // A scan is personal data: no shared cache may keep a copy.
            'cache-control': 'private, no-store',
        },
    });
};
