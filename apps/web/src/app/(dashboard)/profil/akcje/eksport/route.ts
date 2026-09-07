import { NextResponse } from 'next/server';

import { BRAND_SLUG } from '@/lib/brand';
import { api } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

// Passes the backend's file through to the browser. The backend names the file
// and marks it as an attachment, so there is nothing to decide here: reshaping
// the header would only give the person two names for one document.
export async function GET() {
    const response = await api.get(authApiPaths.accountDataExport.format());

    if (!response.ok) {
        return new NextResponse(null, { status: response.status });
    }

    return new NextResponse(await response.text(), {
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Disposition':
                response.headers.get('Content-Disposition') ??
                `attachment; filename="${BRAND_SLUG}-dane.json"`,
        },
    });
}
