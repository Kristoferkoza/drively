import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { getSchoolStudentCompletionPackage } from '../../lib/api/students';
import {
    buildCoursePackageArchive,
    printableDocuments,
} from '../../lib/course-package-archive';
import {
    archiveResponse,
    renderCourseDocuments,
} from '../../lib/render-print-pages';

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
    if (
        !packageState ||
        printableDocuments(packageState.documents).length === 0
    )
        return new NextResponse(null, { status: 404 });

    const course = {
        uuid: courseuuid,
        closedAt: packageState.closedAt,
        documents: packageState.documents,
    };
    const archive = buildCoursePackageArchive({
        course,
        pdfs: await renderCourseDocuments(request, slug, [course]),
    });
    if (!archive) return new NextResponse(null, { status: 502 });

    return archiveResponse(archive);
}
