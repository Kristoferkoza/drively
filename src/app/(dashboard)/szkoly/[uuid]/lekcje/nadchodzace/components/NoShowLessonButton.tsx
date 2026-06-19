'use client';

import { useState, useTransition } from 'react';

import { UserX } from 'lucide-react';
import { toast } from 'sonner';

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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { markLessonNoShowAction } from '../../lib/actions';

interface NoShowLessonButtonProps {
    schoolUuid: string;
    lessonUuid: string;
    triggerClassName?: string;
}

export const NoShowLessonButton = ({
    schoolUuid,
    lessonUuid,
    triggerClassName,
}: NoShowLessonButtonProps) => {
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState('');
    const [pending, startTransition] = useTransition();

    const handleNoShow = () => {
        startTransition(async () => {
            const result = await markLessonNoShowAction(
                schoolUuid,
                lessonUuid,
                note,
            );

            if (result.success) {
                toast.success(
                    result.message ?? 'Nieobecność została oznaczona.',
                );
                setNote('');
                setOpen(false);
            } else {
                toast.error(
                    result.message ?? 'Nie udało się oznaczyć nieobecności.',
                );
            }
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className={triggerClassName}
                >
                    <UserX className="size-4" />
                    Nieobecność
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Oznacz nieobecność</DialogTitle>
                    <DialogDescription>
                        Użyj tej akcji, gdy kursant nie pojawił się na
                        zaplanowanej jeździe. Notatka będzie widoczna w historii
                        lekcji i na karcie kursanta.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-2">
                    <Label htmlFor={`no-show-note-${lessonUuid}`}>
                        Notatka
                    </Label>
                    <Textarea
                        id={`no-show-note-${lessonUuid}`}
                        value={note}
                        maxLength={1200}
                        rows={4}
                        placeholder="Np. kursant nie pojawił się na miejscu startu i nie odebrał telefonu."
                        onChange={(event) => setNote(event.target.value)}
                    />
                    <p className="text-muted-foreground text-xs">
                        Opcjonalnie, maksymalnie 1200 znaków.
                    </p>
                </div>

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={pending}
                        onClick={() => setOpen(false)}
                    >
                        Anuluj
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={pending}
                        onClick={handleNoShow}
                    >
                        <UserX className="size-4" />
                        {pending ? 'Oznaczanie...' : 'Oznacz nieobecność'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
