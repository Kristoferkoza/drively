'use client';

import { useState, useTransition } from 'react';

import { Check } from 'lucide-react';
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

import { completeLessonAction } from '../../lib/actions';

interface CompleteLessonButtonProps {
    schoolSlug: string;
    lessonUuid: string;
    triggerClassName?: string;
}

export const CompleteLessonButton = ({
    schoolSlug,
    lessonUuid,
    triggerClassName,
}: CompleteLessonButtonProps) => {
    const [open, setOpen] = useState(false);
    const [completionNote, setCompletionNote] = useState('');
    const [pending, startTransition] = useTransition();

    const handleComplete = () => {
        startTransition(async () => {
            const result = await completeLessonAction(
                schoolSlug,
                lessonUuid,
                completionNote,
            );

            if (result.success) {
                toast.success(
                    result.message ??
                        'Lekcja została oznaczona jako zakończona.',
                );
                setCompletionNote('');
                setOpen(false);
            } else {
                toast.error(
                    result.message ??
                        'Nie udało się oznaczyć lekcji jako zakończonej.',
                );
            }
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="success"
                    size="xs"
                    className={triggerClassName}
                >
                    <Check className="size-4" />
                    Zakończ
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Zakończ jazdę</DialogTitle>
                    <DialogDescription>
                        Dodaj krótką notatkę po jeździe. Będzie widoczna w
                        historii lekcji i na karcie kursanta.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-2">
                    <Label htmlFor={`completion-note-${lessonUuid}`}>
                        Notatka po jeździe
                    </Label>
                    <Textarea
                        id={`completion-note-${lessonUuid}`}
                        value={completionNote}
                        maxLength={1200}
                        rows={4}
                        placeholder="Np. przećwiczono parkowanie równoległe, do powtórzenia obserwacja lusterek."
                        onChange={(event) =>
                            setCompletionNote(event.target.value)
                        }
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
                        variant="success"
                        disabled={pending}
                        onClick={handleComplete}
                    >
                        <Check className="size-4" />
                        {pending ? 'Kończenie...' : 'Zakończ jazdę'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
