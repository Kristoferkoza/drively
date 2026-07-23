'use client';

import { useState } from 'react';

import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

import { AnnouncementCreateDialogForm } from './AnnouncementCreateDialogForm';

export const AnnouncementCreateDialog = ({
    schoolSlug,
}: {
    schoolSlug: string;
}) => {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm">
                    <Plus className="size-4 shrink-0" aria-hidden="true" />
                    Nowe
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Dodaj ogłoszenie</DialogTitle>
                    <DialogDescription>
                        Przekaż informację dla swoich współpracowników
                    </DialogDescription>
                </DialogHeader>

                <AnnouncementCreateDialogForm
                    schoolSlug={schoolSlug}
                    setOpen={setOpen}
                />
            </DialogContent>
        </Dialog>
    );
};
