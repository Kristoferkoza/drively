'use client';

import { useEffect, useState, useTransition } from 'react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

import { updateAnnouncement } from '../lib/actions';
import type { Announcement } from '../lib/schemas';

export const AnnouncementEditDialog = ({
    schoolUuid,
    item,
    open,
    onOpenChange,
    onSuccess,
}: {
    schoolUuid: string;
    item: Announcement;
    open: boolean;
    onOpenChange(open: boolean): void;
    onSuccess(updatedAnnouncement: Announcement): void;
}) => {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [pinned, setPinned] = useState(false);
    const [pending, startTransition] = useTransition();

    useEffect(() => {
        if (!item || !open) return;

        setTitle(item.title);
        setContent(item.content);
        setPinned(item.pinned);
    }, [item, open]);

    const canSave =
        title.trim().length >= 10 &&
        title.trim().length <= 150 &&
        content.trim().length >= 10 &&
        content.trim().length <= 1000;

    const handleSave = () => {
        if (!item || !canSave || pending) return;

        startTransition(async () => {
            const result = await updateAnnouncement(schoolUuid, item.uuid, {
                title: title.trim(),
                content: content.trim(),
                pinned,
            });

            if (!result.success || !result.announcement) {
                toast.error(
                    result.message ?? 'Nie udało się zapisać ogłoszenia.',
                );
                return;
            }

            onSuccess(result.announcement);
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Edytuj ogłoszenie</DialogTitle>
                    <DialogDescription>
                        Zmień treść ogłoszenia i zapisz.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="space-y-2">
                        <Label htmlFor="ann-title">Tytuł</Label>
                        <Input
                            id="ann-title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Tytuł ogłoszenia..."
                            disabled={pending}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="ann-content">Treść</Label>
                        <Textarea
                            id="ann-content"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Treść ogłoszenia..."
                            rows={6}
                            disabled={pending}
                        />
                    </div>

                    <div className="flex items-center gap-3">
                        <Switch
                            id="ann-pinned"
                            checked={pinned}
                            onCheckedChange={setPinned}
                            disabled={pending}
                        />
                        <Label htmlFor="ann-pinned" className="text-sm">
                            Przypnij na górze listy
                        </Label>
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={pending}
                    >
                        Anuluj
                    </Button>
                    <Button disabled={!canSave || pending} onClick={handleSave}>
                        Zapisz zmiany
                        {pending && <Spinner className="size-4" />}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
