'use client';

import { useEffect, useState } from 'react';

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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

import type { Announcement } from '../lib/schemas';

export const AnnouncementEditDialog = ({
    item,
    open,
    onOpenChange,
    onSuccess,
}: {
    item: Announcement;
    open: boolean;
    onOpenChange(open: boolean): void;
    onSuccess(updatedAnnouncement: Announcement): void;
}) => {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [pinned, setPinned] = useState(false);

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
        if (!item || !canSave) return;

        onSuccess({
            ...item,
            title: title.trim(),
            content: content.trim(),
            pinned,
            editedAt: new Date(),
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
                        />
                    </div>

                    <div className="flex items-center gap-3">
                        <Switch
                            id="ann-pinned"
                            checked={pinned}
                            onCheckedChange={setPinned}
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
                    >
                        Anuluj
                    </Button>
                    <Button disabled={!canSave} onClick={handleSave}>
                        Zapisz zmiany
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
