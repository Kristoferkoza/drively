'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

import { attachmentHref } from '@/lib/documents/attachment-href';
import { formatDateTime } from '@/lib/formatters/date';

import { deleteSchoolCourseDocumentAttachment } from '../lib/actions';
import type { SchoolCourseDocument } from '../lib/schemas';

type DocumentAttachment = SchoolCourseDocument['attachments'][number];

interface DocumentAttachmentsListProps {
    schoolSlug: string;
    document: SchoolCourseDocument;
}

/**
 * Every file a student has ever sent for this document, oldest to newest, each
 * with its own delete action.
 *
 * A scan uploaded to the wrong student's document (two students sharing a
 * surname is routine for an office) used to have no way out of the product
 * except waiting for the 24-month retention sweep (QA-WEB-030). This is the
 * same screen and the same `documents:manage` capability that already covers
 * upload and status changes, so removing a misfiled file needs no separate
 * permission question.
 */
export const DocumentAttachmentsList = ({
    schoolSlug,
    document,
}: DocumentAttachmentsListProps) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [attachmentToDelete, setAttachmentToDelete] =
        useState<DocumentAttachment | null>(null);

    if (document.attachments.length === 0) {
        return (
            <p className="text-muted-foreground text-xs">
                Brak przesłanych plików.
            </p>
        );
    }

    const handleConfirmDelete = () => {
        if (!attachmentToDelete || pending) return;
        const attachmentUuid = attachmentToDelete.uuid;

        startTransition(async () => {
            const result = await deleteSchoolCourseDocumentAttachment(
                schoolSlug,
                document.uuid,
                attachmentUuid,
            );

            if (!result.success) {
                toast.error(
                    result.message ?? 'Nie udało się usunąć załącznika.',
                );
                return;
            }

            setAttachmentToDelete(null);
            toast.success('Załącznik został usunięty.');
            router.refresh();
        });
    };

    return (
        <>
            <ul className="divide-border divide-y">
                {document.attachments.map((attachment) => (
                    <li
                        key={attachment.uuid}
                        className="flex items-center justify-between gap-2 py-1.5 text-xs first:pt-0 last:pb-0"
                    >
                        <div className="min-w-0">
                            <a
                                href={
                                    attachmentHref(attachment.url) ?? undefined
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="block truncate font-bold underline-offset-4 hover:underline"
                            >
                                {attachment.originalFilename}
                            </a>
                            <p className="text-muted-foreground truncate">
                                {attachment.uploadedByName || 'Kursant'},{' '}
                                {formatDateTime(attachment.createdAt)}
                            </p>
                        </div>
                        <Button
                            type="button"
                            variant="destructive-outline"
                            size="xs"
                            icon={Trash2}
                            aria-label={`Usuń plik ${attachment.originalFilename}`}
                            onClick={() => setAttachmentToDelete(attachment)}
                        >
                            Usuń
                        </Button>
                    </li>
                ))}
            </ul>

            <AlertDialog
                open={attachmentToDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setAttachmentToDelete(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Usuń plik</AlertDialogTitle>
                        <AlertDialogDescription>
                            Czy na pewno chcesz usunąć plik
                            {attachmentToDelete
                                ? ` „${attachmentToDelete.originalFilename}”`
                                : ''}
                            ? Tej operacji nie można cofnąć.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Anuluj</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleConfirmDelete}
                            disabled={pending}
                        >
                            Usuń
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
