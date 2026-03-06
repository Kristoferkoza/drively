'use client';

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

import type { Announcement } from '../lib/schemas';

export const AnnouncementDeleteDialog = ({
    item,
    open,
    onOpenChange,
    onConfirm,
}: {
    item: Announcement;
    open: boolean;
    onOpenChange(open: boolean): void;
    onConfirm(): void;
}) => {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Usuń ogłoszenie</AlertDialogTitle>
                    <AlertDialogDescription>
                        Czy na pewno chcesz usunąć ogłoszenie
                        {` „${item.title}”`}? Tej operacji nie można cofnąć.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel>Anuluj</AlertDialogCancel>
                    <AlertDialogAction onClick={onConfirm}>
                        Usuń
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
