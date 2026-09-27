import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { parseApiErrorMessage } from '@/lib/api-errors';

import { getSchoolDocumentBulkDownload } from '../../lib/api/documents';
import { buildBulkExportArchive } from '../../lib/course-package-archive';
import {
    archiveResponse,
    renderCourseDocuments,
} from '../../lib/render-print-pages';
import { rawDocumentBulkExportSchema } from '../../lib/schemas/document-bulk-export';

const FAILED =
    'Nie udało się przygotować archiwum. Spróbuj ponownie za chwilę.';

// The screen shows a plain-text answer as it is, so a refusal reads as advice.
const sentence = (text: string, status: number) =>
    new NextResponse(text, {
        status,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> },
) {
    const { slug } = await params;
    const search = request.nextUrl.searchParams;

    // The backend selects from the reader's own scope, caps the download and
    // spends its own rate budget; every refusal comes back as its sentence.
    const response = await getSchoolDocumentBulkDownload(slug, {
        closedFrom: search.get('od') || undefined,
        closedTo: search.get('do') || undefined,
        readyOnly: search.get('tylkoGotowe') === '1',
    });
    if (!response.ok) {
        return sentence(
            await parseApiErrorMessage(response, FAILED),
            response.status,
        );
    }

    const exportData = rawDocumentBulkExportSchema.parse(await response.json());
    const courses = exportData.courses.map((course) => ({
        uuid: course.enrollmentUuid,
        closedAt: course.closedAt,
        studentName: course.studentName,
        documents: course.documents ?? [],
    }));

    if (courses.length === 0) {
        return sentence('W tym zakresie nie ma kursów do pobrania.', 404);
    }

    const archive = buildBulkExportArchive({
        fileName: exportData.fileName,
        courses,
        skippedCourses: exportData.skipped,
        pdfs: await renderCourseDocuments(request, slug, courses),
    });
    if (!archive) {
        return sentence(FAILED, 502);
    }

    return archiveResponse(archive);
}
