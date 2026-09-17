'use client';

import { useState } from 'react';

import { FilePen } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

import type { SchoolCourseDocument } from '../lib/schemas';
import { DocumentUpdateForm } from './DocumentUpdateForm';

interface DocumentActionsDialogProps {
    schoolSlug: string;
    document: SchoolCourseDocument;
}

// The form used to live inside the handling cell, so every row of a 201-row
// table carried a select, two inputs and two buttons, and the column ran 448px
// wide. The row now states the document; handling has a dialog.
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

                <DocumentUpdateForm
                    schoolSlug={schoolSlug}
                    document={document}
                />
            </DialogContent>
        </Dialog>
    );
};
