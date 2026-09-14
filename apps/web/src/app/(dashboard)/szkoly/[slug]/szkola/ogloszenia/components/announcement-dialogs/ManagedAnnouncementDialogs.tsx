import type { Dispatch, SetStateAction } from 'react';

import type { Announcement } from '../../lib/schemas';
import { AnnouncementDeleteDialog } from '../AnnouncementDeleteDialog';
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
    onDelete: () => void;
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
    onDelete,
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
                onDelete={onDelete}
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

            <AnnouncementDeleteDialog
                item={selectedAnnouncement}
                open={activeDialog === 'delete'}
                onOpenChange={(open) => {
                    setActiveDialog(open ? 'delete' : 'view');
                }}
                onConfirm={onDelete}
            />
        </>
    );
};
