'use client';

import type { Announcement } from '../lib/schemas';
import { ManagedAnnouncementDialogs } from './announcement-dialogs/ManagedAnnouncementDialogs';
import { useAnnouncementDialogs } from './announcement-dialogs/useAnnouncementDialogs';
import { AnnouncementsList } from './AnnouncementsList';

interface AnnouncementsDialogsControllerProps {
    schoolUuid: string;
    announcements: Announcement[];
    canManageAnnouncements: boolean;
}

export const AnnouncementsDialogsController = ({
    schoolUuid,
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
        schoolUuid,
        initialAnnouncements,
    });

    return (
        <>
            <AnnouncementsList
                announcements={announcements}
                onSelect={openViewDialog}
            />

            <ManagedAnnouncementDialogs
                schoolUuid={schoolUuid}
                activeDialog={activeDialog}
                selectedAnnouncement={selectedAnnouncement}
                canManageAnnouncements={canManageAnnouncements}
                setActiveDialog={setActiveDialog}
                onCloseAll={closeAllDialogs}
                onDelete={handleDeleteSuccess}
                onEdit={openEditDialog}
                onEditSuccess={handleEditSuccess}
                onTogglePin={handleTogglePin}
            />
        </>
    );
};
