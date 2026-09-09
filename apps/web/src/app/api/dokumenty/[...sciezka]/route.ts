import { NextResponse } from 'next/server';

import { attachmentApiPath } from '@/lib/documents/attachment-href';
import { api } from '@/server/api';

export const dynamic = 'force-dynamic';

// A scan is not served from `/media/` any more: it lives outside MEDIA_ROOT and
// leaves the backend only through an endpoint that resolves the membership
// first. That endpoint wants a bearer token and a browser cannot attach one, so
// the panel link points here. No permission logic lives in this file: whatever
// the backend answers is passed through unchanged.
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
