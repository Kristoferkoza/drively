import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

export const AnnouncementCreateDialog = () => {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button size="sm">
                    <Plus className="size-4 shrink-0" aria-hidden="true" />
                    Nowe
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Dodaj Ogłoszenie</DialogTitle>
                    <DialogDescription>
                        Przekaż informację dla swoich współpracowników
                    </DialogDescription>
                </DialogHeader>

                <DialogFooter></DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
