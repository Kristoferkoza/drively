'use client';

import { useMemo, useState } from 'react';

import { Megaphone } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import type { Announcement } from '../lib/schemas';
import { AnnouncementDeleteDialog } from './AnnouncementDeleteDialog';
import { AnnouncementEditDialog } from './AnnouncementEditDialog';
import { AnnouncementViewDialog } from './AnnouncementViewDialog';
import { AnnouncementsList } from './AnnouncementsList';
import { AnnouncementsToolbar } from './AnnouncementsToolbar';

export const AnnouncementsView = ({
    schoolUuid,
    initialAnnouncements,
    canManageAnnouncements,
}: {
    schoolUuid: string;
    initialAnnouncements: Announcement[];
    canManageAnnouncements: boolean;
}) => {
    const [announcements, setAnnouncements] =
        useState<Announcement[]>(initialAnnouncements);

    const [viewUuid, setViewUuid] = useState<string | null>(null);

    const [editOpen, setEditOpen] = useState(false);
    const [editUuid, setEditUuid] = useState<string | null>(null);

    const [deleteUuid, setDeleteUuid] = useState<string | null>(null);

    const viewItem = useMemo(
        () => announcements.find((a) => a.uuid === viewUuid) ?? null,
        [announcements, viewUuid],
    );

    const editItem = useMemo(
        () => announcements.find((a) => a.uuid === editUuid) ?? null,
        [announcements, editUuid],
    );

    const pinnedCount = useMemo(
        () => announcements.filter((a) => a.pinned).length,
        [announcements],
    );

    const openCreate = () => {
        setEditUuid(null);
        setEditOpen(true);
    };

    const openEdit = (uuid: string) => {
        setEditUuid(uuid);
        setEditOpen(true);
        setViewUuid(null);
    };

    const togglePin = (uuid: string) => {
        setAnnouncements((prev) =>
            prev.map((a) =>
                a.uuid === uuid ? { ...a, pinned: !a.pinned } : a,
            ),
        );
    };

    const saveAnnouncement = (payload: {
        title: string;
        content: string;
        pinned: boolean;
    }) => {
        const now = new Date();

        setAnnouncements((prev) => {
            if (editItem) {
                return prev.map((a) =>
                    a.uuid === editItem.uuid
                        ? {
                              ...a,
                              title: payload.title,
                              content: payload.content,
                              pinned: payload.pinned,
                              editedAt: now,
                          }
                        : a,
                );
            }

            const created: Announcement = {
                uuid: crypto.randomUUID(),
                title: payload.title,
                content: payload.content,
                pinned: payload.pinned,
                date: now,
                authorName: 'Właściciel',
                editedAt: null,
            };

            return [created, ...prev];
        });

        setEditOpen(false);
    };

    const deleteAnnouncement = (uuid: string) => {
        setAnnouncements((prev) => prev.filter((a) => a.uuid !== uuid));
        setDeleteUuid(null);
        setViewUuid(null);
    };

    return (
        <div className="space-y-6">
            <DashboardHeader icon={Megaphone} title="Ogłoszenia" color="red" />

            <AnnouncementsToolbar
                schoolUuid={schoolUuid}
                totalCount={announcements.length}
                pinnedCount={pinnedCount}
                canManageAnnouncements={canManageAnnouncements}
                onCreate={openCreate}
            />

            <AnnouncementsList
                items={announcements}
                onSelect={(uuid) => setViewUuid(uuid)}
            />

            <AnnouncementViewDialog
                item={viewItem}
                open={Boolean(viewItem)}
                onOpenChange={(open) => {
                    if (!open) setViewUuid(null);
                }}
                canManageAnnouncements={canManageAnnouncements}
                onEdit={() => viewItem && openEdit(viewItem.uuid)}
                onTogglePin={() => viewItem && togglePin(viewItem.uuid)}
                onDelete={() => viewItem && setDeleteUuid(viewItem.uuid)}
            />

            <AnnouncementEditDialog
                open={editOpen}
                onOpenChange={setEditOpen}
                item={editItem}
                onSave={saveAnnouncement}
            />

            <AnnouncementDeleteDialog
                open={Boolean(deleteUuid)}
                onOpenChange={(open) => {
                    if (!open) setDeleteUuid(null);
                }}
                onConfirm={() => deleteUuid && deleteAnnouncement(deleteUuid)}
            />
        </div>
    );
};
