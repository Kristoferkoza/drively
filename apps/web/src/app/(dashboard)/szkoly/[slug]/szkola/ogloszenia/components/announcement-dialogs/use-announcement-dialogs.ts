'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { deleteAnnouncement, updateAnnouncement } from '../../lib/actions';
import type { Announcement } from '../../lib/schemas';
import { sortAnnouncements } from './announcement-dialog-helpers';
import type { ActiveAnnouncementDialog } from './announcement-dialog-types';

interface UseAnnouncementDialogsParams {
    schoolSlug: string;
    initialAnnouncements: Announcement[];
}

export const useAnnouncementDialogs = ({
    schoolSlug,
    initialAnnouncements,
}: UseAnnouncementDialogsParams) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    const [announcements, setAnnouncements] = useState<Announcement[]>(() =>
        sortAnnouncements(initialAnnouncements),
    );
    const [selectedAnnouncementUuid, setSelectedAnnouncementUuid] = useState<
        string | null
    >(null);
    const [activeDialog, setActiveDialog] =
        useState<ActiveAnnouncementDialog>(null);

    const selectedAnnouncement = useMemo(() => {
        return (
            announcements.find(
                (announcement) =>
                    announcement.uuid === selectedAnnouncementUuid,
            ) ?? null
        );
    }, [announcements, selectedAnnouncementUuid]);

    const openViewDialog = (announcement: Announcement) => {
        setSelectedAnnouncementUuid(announcement.uuid);
        setActiveDialog('view');
    };

    const openEditDialog = () => {
        if (!selectedAnnouncement) return;
        setActiveDialog('edit');
    };

    const openDeleteDialog = () => {
        if (!selectedAnnouncement) return;
        setActiveDialog('delete');
    };

    const closeAllDialogs = () => {
        setActiveDialog(null);
        setSelectedAnnouncementUuid(null);
    };

    const handleTogglePin = () => {
        if (!selectedAnnouncement || pending) return;

        const nextPinnedValue = !selectedAnnouncement.pinned;

        startTransition(async () => {
            const result = await updateAnnouncement(
                schoolSlug,
                selectedAnnouncement.uuid,
                { pinned: nextPinnedValue },
            );

            if (!result.success || !result.announcement) {
                toast.error(
                    result.message ?? 'Nie udało się zapisać ogłoszenia.',
                );
                return;
            }

            const updatedAnnouncement = result.announcement;

            setAnnouncements((prev) =>
                sortAnnouncements(
                    prev.map((announcement) =>
                        announcement.uuid === selectedAnnouncement.uuid
                            ? updatedAnnouncement
                            : announcement,
                    ),
                ),
            );

            toast.success(
                nextPinnedValue
                    ? 'Ogłoszenie zostało przypięte.'
                    : 'Ogłoszenie zostało odpięte.',
            );

            router.refresh();
        });
    };

    const handleEditSuccess = (updatedAnnouncement: Announcement) => {
        setAnnouncements((prev) =>
            sortAnnouncements(
                prev.map((announcement) =>
                    announcement.uuid === updatedAnnouncement.uuid
                        ? updatedAnnouncement
                        : announcement,
                ),
            ),
        );

        setSelectedAnnouncementUuid(updatedAnnouncement.uuid);
        setActiveDialog('view');

        toast.success('Ogłoszenie zostało zaktualizowane.');
        router.refresh();
    };

    const handleDeleteSuccess = () => {
        if (!selectedAnnouncement || pending) return;

        startTransition(async () => {
            const announcementUuid = selectedAnnouncement.uuid;
            const result = await deleteAnnouncement(
                schoolSlug,
                announcementUuid,
            );

            if (!result.success) {
                toast.error(
                    result.message ?? 'Nie udało się usunąć ogłoszenia.',
                );
                return;
            }

            setAnnouncements((prev) =>
                prev.filter(
                    (announcement) => announcement.uuid !== announcementUuid,
                ),
            );

            closeAllDialogs();
            toast.success('Ogłoszenie zostało usunięte.');

            router.refresh();
        });
    };

    return {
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
    };
};
