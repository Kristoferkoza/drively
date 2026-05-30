'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { deleteAnnouncement, updateAnnouncement } from '../lib/actions';
import type { Announcement } from '../lib/schemas';
import { AnnouncementDeleteDialog } from './AnnouncementDeleteDialog';
import { AnnouncementEditDialog } from './AnnouncementEditDialog';
import { AnnouncementViewDialog } from './AnnouncementViewDialog';
import { AnnouncementsList } from './AnnouncementsList';

type ActiveDialog = 'view' | 'edit' | 'delete' | null;

const sortAnnouncements = (items: Announcement[]) => {
    return [...items].sort((a, b) => {
        if (a.pinned !== b.pinned) {
            return Number(b.pinned) - Number(a.pinned);
        }

        return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
};

export const AnnouncementsDialogsController = ({
    schoolUuid,
    announcements: initialAnnouncements,
    canManageAnnouncements,
}: {
    schoolUuid: string;
    announcements: Announcement[];
    canManageAnnouncements: boolean;
}) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    const [announcements, setAnnouncements] = useState<Announcement[]>(
        sortAnnouncements(initialAnnouncements),
    );
    const [selectedAnnouncementUuid, setSelectedAnnouncementUuid] = useState<
        string | null
    >(null);
    const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);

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
                schoolUuid,
                selectedAnnouncement.uuid,
                { pinned: nextPinnedValue },
            );

            if (!result.success || !result.announcement) {
                toast.error(
                    result.message ?? 'Nie udało się zapisać ogłoszenia.',
                );
                return;
            }

            setAnnouncements((prev) =>
                sortAnnouncements(
                    prev.map((announcement) =>
                        announcement.uuid === selectedAnnouncement.uuid
                            ? result.announcement!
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
                schoolUuid,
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

    return (
        <>
            <AnnouncementsList
                announcements={announcements}
                onSelect={openViewDialog}
            />

            {selectedAnnouncement && (
                <AnnouncementViewDialog
                    item={selectedAnnouncement}
                    open={activeDialog === 'view'}
                    onOpenChange={(open) => {
                        if (!open) closeAllDialogs();
                    }}
                    canManageAnnouncements={canManageAnnouncements}
                    onTogglePin={handleTogglePin}
                    onEdit={openEditDialog}
                    onDelete={openDeleteDialog}
                />
            )}

            {selectedAnnouncement && (
                <AnnouncementEditDialog
                    schoolUuid={schoolUuid}
                    item={selectedAnnouncement}
                    open={activeDialog === 'edit'}
                    onOpenChange={(open) => {
                        setActiveDialog(open ? 'edit' : 'view');
                    }}
                    onSuccess={handleEditSuccess}
                />
            )}

            {selectedAnnouncement && (
                <AnnouncementDeleteDialog
                    item={selectedAnnouncement}
                    open={activeDialog === 'delete'}
                    onOpenChange={(open) => {
                        setActiveDialog(open ? 'delete' : 'view');
                    }}
                    onConfirm={handleDeleteSuccess}
                />
            )}
        </>
    );
};
