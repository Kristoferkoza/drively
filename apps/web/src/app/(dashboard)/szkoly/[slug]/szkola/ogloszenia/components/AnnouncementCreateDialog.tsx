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
                <Button size="sm" icon={Plus}>
                    Nowe
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Dodaj ogłoszenie</DialogTitle>
                    <DialogDescription>
                        Przekaż informację kursantom i pracownikom szkoły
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
