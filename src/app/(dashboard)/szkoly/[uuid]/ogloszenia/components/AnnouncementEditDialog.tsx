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
    open,
    onOpenChange,
    item,
    onSave,
}: {
    open: boolean;
    onOpenChange(open: boolean): void;
    item: Announcement | null;
    onSave(payload: { title: string; content: string; pinned: boolean }): void;
}) => {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [pinned, setPinned] = useState(false);

    useEffect(() => {
        if (!open) return;

        setTitle(item?.title ?? '');
        setContent(item?.content ?? '');
        setPinned(item?.pinned ?? false);
    }, [open, item]);

    const canSave = title.trim().length > 0 && content.trim().length > 0;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {item ? 'Edytuj ogłoszenie' : 'Nowe ogłoszenie'}
                    </DialogTitle>
                    <DialogDescription>
                        {item
                            ? 'Zmień treść ogłoszenia i zapisz.'
                            : 'Utwórz nowe ogłoszenie dla pracowników.'}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="space-y-2">
                        <Label htmlFor="ann-title">Tytuł</Label>
                        <Input
                            id="ann-title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Tytuł ogłoszenia…"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="ann-content">Treść</Label>
                        <Textarea
                            id="ann-content"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Treść ogłoszenia…"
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
                    <Button
                        onClick={() => onSave({ title, content, pinned })}
                        disabled={!canSave}
                    >
                        {item ? 'Zapisz zmiany' : 'Opublikuj'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};