import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { getSchoolFinancesCsv } from '../lib/api';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> },
) {
    const { slug } = await params;
    const searchParams = request.nextUrl.searchParams;
    const response = await getSchoolFinancesCsv(slug, {
        search: searchParams.get('szukaj') || '',
        category: searchParams.get('kategoria') || '',
        status: searchParams.get('status') || '',
        dateFrom: searchParams.get('od') || '',
        dateTo: searchParams.get('do') || '',
        sortBy: searchParams.get('sortowanie') || '',
    });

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
