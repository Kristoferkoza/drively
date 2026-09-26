'use client';

import type { Announcement } from '../lib/schemas';
import { AnnouncementsList } from './AnnouncementsList';
import { ManagedAnnouncementDialogs } from './announcement-dialogs/ManagedAnnouncementDialogs';
import { useAnnouncementDialogs } from './announcement-dialogs/use-announcement-dialogs';

interface AnnouncementsDialogsControllerProps {
    schoolSlug: string;
    announcements: Announcement[];
    canManageAnnouncements: boolean;
}

export const AnnouncementsDialogsController = ({
    schoolSlug,
    announcements: initialAnnouncements,
    canManageAnnouncements,
}: AnnouncementsDialogsControllerProps) => {
    const {
        activeDialog,
        announcements,
        selectedAnnouncement,
        closeAllDialogs,
        handleDeleteSuccess,
        handleEditSuccess,
        handleTogglePin,
        openDeleteDialog,
        openEditDialog,
        openViewDialog,
        setActiveDialog,
    } = useAnnouncementDialogs({
        schoolSlug,
        initialAnnouncements,
    });

    return (
        <>
            <AnnouncementsList
                announcements={announcements}
                onSelect={openViewDialog}
                canManage={canManageAnnouncements}
            />

            <ManagedAnnouncementDialogs
                schoolSlug={schoolSlug}
                activeDialog={activeDialog}
                selectedAnnouncement={selectedAnnouncement}
                canManageAnnouncements={canManageAnnouncements}
                setActiveDialog={setActiveDialog}
                onCloseAll={closeAllDialogs}
                onRequestDelete={openDeleteDialog}
                onConfirmDelete={handleDeleteSuccess}
                onEdit={openEditDialog}
                onEditSuccess={handleEditSuccess}
                onTogglePin={handleTogglePin}
            />
        </>
    );
};
