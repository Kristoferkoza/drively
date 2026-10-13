import type { Dispatch, SetStateAction } from 'react';

import { ConfirmDialog } from '@/components/ConfirmDialog';

import type { Announcement } from '../../lib/schemas';
import { AnnouncementEditDialog } from '../AnnouncementEditDialog';
import { AnnouncementViewDialog } from '../AnnouncementViewDialog';
import type { ActiveAnnouncementDialog } from './announcement-dialog-types';

interface ManagedAnnouncementDialogsProps {
    schoolSlug: string;
    activeDialog: ActiveAnnouncementDialog;
    selectedAnnouncement: Announcement | null;
    canManageAnnouncements: boolean;
    setActiveDialog: Dispatch<SetStateAction<ActiveAnnouncementDialog>>;
    onCloseAll: () => void;
    onRequestDelete: () => void;
    onConfirmDelete: () => void;
    onEdit: () => void;
    onEditSuccess: (updatedAnnouncement: Announcement) => void;
    onTogglePin: () => void;
}

export const ManagedAnnouncementDialogs = ({
    schoolSlug,
    activeDialog,
    selectedAnnouncement,
    canManageAnnouncements,
    setActiveDialog,
    onCloseAll,
    onRequestDelete,
    onConfirmDelete,
    onEdit,
    onEditSuccess,
    onTogglePin,
}: ManagedAnnouncementDialogsProps) => {
    if (!selectedAnnouncement) {
        return null;
    }

    return (
        <>
            <AnnouncementViewDialog
                item={selectedAnnouncement}
                open={activeDialog === 'view'}
                onOpenChange={(open) => {
                    if (!open) onCloseAll();
                }}
                canManageAnnouncements={canManageAnnouncements}
                onTogglePin={onTogglePin}
                onEdit={onEdit}
                onDelete={onRequestDelete}
            />

            <AnnouncementEditDialog
                schoolSlug={schoolSlug}
                item={selectedAnnouncement}
                open={activeDialog === 'edit'}
                onOpenChange={(open) => {
                    setActiveDialog(open ? 'edit' : 'view');
                }}
                onSuccess={onEditSuccess}
            />

            <ConfirmDialog
                variant="destructive"
                open={activeDialog === 'delete'}
                onOpenChange={(open) => {
                    setActiveDialog(open ? 'delete' : 'view');
                }}
                title="Usuń ogłoszenie"
                description={`Czy na pewno chcesz usunąć ogłoszenie „${selectedAnnouncement.title}”? Tej operacji nie można cofnąć.`}
                confirmLabel="Usuń"
                onConfirm={onConfirmDelete}
            />
        </>
    );
};
