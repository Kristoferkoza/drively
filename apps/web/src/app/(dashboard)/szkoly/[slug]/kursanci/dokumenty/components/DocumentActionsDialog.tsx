'use client';

import { useState } from 'react';

import { FilePen } from 'lucide-react';

import { CourseDocumentUploadForm } from '@/components/course-readiness/CourseDocumentUploadForm';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

import { uploadSchoolCourseDocument } from '../lib/actions';
import type { SchoolCourseDocument } from '../lib/schemas';
import { DocumentAttachmentsList } from './DocumentAttachmentsList';
import { DocumentUpdateForm } from './DocumentUpdateForm';

interface DocumentActionsDialogProps {
    schoolSlug: string;
    document: SchoolCourseDocument;
}

/**
 * Handling one document, out of the table row.
 *
 * The upload form and the status form used to live inside the "Obsługa" cell,
 * so every row of a 201-row table carried a file picker, a select, two inputs
 * and two buttons. That made the column 448px wide, squeezed the columns that
 * actually say what the document is, and turned each row into a small page. The
 * owner called it out in the phase 7 audit (note 27). The row now states the
 * document, and handling it happens where a form belongs.
 */
export const DocumentActionsDialog = ({
    schoolSlug,
    document,
}: DocumentActionsDialogProps) => {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" icon={FilePen}>
                    Obsłuż
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{document.typeLabel}</DialogTitle>
                    <DialogDescription>
                        {document.studentName}, {document.courseLabel}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    <section className="space-y-2">
                        <h3 className="text-sm font-bold">Przesłane pliki</h3>
                        <DocumentAttachmentsList
                            schoolSlug={schoolSlug}
                            document={document}
                        />
                    </section>

                    <section className="space-y-2">
                        <h3 className="text-sm font-bold">Plik dokumentu</h3>
                        <CourseDocumentUploadForm
                            documentUuid={document.uuid}
                            uploadAction={uploadSchoolCourseDocument.bind(
                                null,
                                schoolSlug,
                            )}
                        />
                    </section>

                    <section className="space-y-2">
                        <h3 className="text-sm font-bold">
                            Status i dane dokumentu
                        </h3>
                        <DocumentUpdateForm
                            schoolSlug={schoolSlug}
                            document={document}
                        />
                    </section>
                </div>
            </DialogContent>
        </Dialog>
    );
};
