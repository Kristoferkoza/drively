import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { schoolRoutes } from '@/lib/routes';
import { getInternalWebUrl } from '@/server/env';

import { getSchoolStudentCompletionPackage } from '../../lib/api';
import {
    buildCoursePackageArchive,
    printableDocuments,
} from '../../lib/course-package-archive';
import { renderPrintPages } from '../../lib/render-print-pages';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string; courseuuid: string }> },
) {
    const { slug, courseuuid } = await params;

    // The backend scopes the package to the reader's school and permissions
    // and answers 403 or 404 otherwise, so a foreign course stops here.
    const packageState = await getSchoolStudentCompletionPackage(
        slug,
        courseuuid,
    );
    if (!packageState) return new NextResponse(null, { status: 404 });

    const documents = printableDocuments(packageState);
    if (documents.length === 0) return new NextResponse(null, { status: 404 });

    const coursePath = schoolRoutes.student.format({
        schoolSlug: slug,
        courseUuid: courseuuid,
    });
    const rendered = await renderPrintPages({
        origin: getInternalWebUrl() || request.nextUrl.origin,
        cookies: request.cookies.getAll(),
        paths: documents.map((document) => `${coursePath}/${document.route}`),
    });

    const archive = buildCoursePackageArchive({
        packageState,
        courseUuid: courseuuid,
        pdfs: new Map(
            documents.map((document, index) => [
                document.route,
                rendered.at(index) ?? null,
            ]),
        ),
    });
    if (!archive) return new NextResponse(null, { status: 502 });

    return new NextResponse(archive.body, {
        headers: {
            'Content-Type': 'application/zip',
            'Content-Disposition': `attachment; filename="${archive.fileName}"`,
            'Cache-Control': 'no-store',
        },
    });
}
