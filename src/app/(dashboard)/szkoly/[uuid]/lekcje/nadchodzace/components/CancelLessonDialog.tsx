'use client';

import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { XCircle } from 'lucide-react';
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
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import type { FormState } from '@/types/formState';

import { cancelLessonAction } from '../../lib/actions';

const INITIAL_STATE: FormState = { success: false };

interface CancelLessonDialogProps {
    schoolUuid: string;
    lessonUuid: string;
}

export const CancelLessonDialog = ({
    schoolUuid,
    lessonUuid,
}: CancelLessonDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [state, formAction, pending] = useActionState(
        cancelLessonAction,
        INITIAL_STATE,
    );

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            setOpen(false);
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [router, state.message, state.success]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="destructive">
                    <XCircle className="size-4" aria-hidden="true" />
                    Odwołaj
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Odwołaj jazdę</DialogTitle>
                    <DialogDescription>
                        Podaj powód odwołania. Kursant zobaczy go w
                        powiadomieniu i historii lekcji.
                    </DialogDescription>
                </DialogHeader>

                <form action={formAction} className="space-y-4">
                    <input type="hidden" name="schoolUuid" value={schoolUuid} />
                    <input type="hidden" name="lessonUuid" value={lessonUuid} />

                    <div className="space-y-2">
                        <Label htmlFor={`cancel-reason-${lessonUuid}`}>
                            Powód
                        </Label>
                        <Textarea
                            id={`cancel-reason-${lessonUuid}`}
                            name="reason"
                            minLength={5}
                            maxLength={255}
                            required
                            placeholder="np. Instruktor jest niedostępny w tym terminie."
                        />
                    </div>

                    <DialogFooter>
                        <Button
                            type="submit"
                            variant="destructive"
                            disabled={pending}
                        >
                            {pending && <Spinner />}
                            Odwołaj jazdę
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
