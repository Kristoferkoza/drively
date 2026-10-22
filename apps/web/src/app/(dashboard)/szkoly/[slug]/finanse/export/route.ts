import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { getSchoolFinancesCsv } from '../lib/api';
import {
    loadFinanceExportSearchParams,
    toFinanceApiParams,
} from '../lib/searchParams';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> },
) {
    const { slug } = await params;
    const response = await getSchoolFinancesCsv(
        slug,
        toFinanceApiParams(loadFinanceExportSearchParams(request.nextUrl)),
    );

    if (!response.ok) {
        return new NextResponse(null, { status: response.status });
    }

    const body = await response.text();
    return new NextResponse(body, {
        headers: {
            'Content-Type': response.headers.get('Content-Type') || 'text/csv',
            'Content-Disposition':
                response.headers.get('Content-Disposition') ||
                `attachment; filename="${slug}-finanse.csv"`,
        },
    });
}
