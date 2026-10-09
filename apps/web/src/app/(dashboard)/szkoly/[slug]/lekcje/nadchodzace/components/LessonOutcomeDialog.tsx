'use client';

import {
    useState,
    useTransition,
    type ComponentProps,
    type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';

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

import type { FormState } from '@/types/form-state';

import type { MenuOpenedDialog } from './lesson-action-dialog';

type ButtonVariant = ComponentProps<typeof Button>['variant'];
type ButtonIcon = ComponentProps<typeof Button>['icon'];

interface LessonOutcomeDialogProps {
    schoolSlug: string;
    lessonUuid: string;
    /** Student, day and hour, so the dialog says which lesson it closes. */
    lessonLabel: string;
    triggerClassName?: string;
    /** Keeps the label/textarea association unique per lesson row. */
    idPrefix: string;
    trigger: { icon: ButtonIcon; variant: ButtonVariant; label: string };
    title: string;
    description: ReactNode;
    fieldLabel: string;
    placeholder: string;
    confirm: {
        icon: ButtonIcon;
        variant: ButtonVariant;
        label: string;
        pendingLabel: string;
    };
    successMessage: string;
    /** Where the next step waits, offered on the success toast. */
    successLink?: { label: string; href: string };
    errorMessage: string;
    action: (
        schoolSlug: string,
        lessonUuid: string,
        note: string,
    ) => Promise<FormState>;
    /** Opened from a menu: no trigger of its own. */
    menu?: MenuOpenedDialog;
}

/** Completed and no-show are the same flow with different copy and action. */
export const LessonOutcomeDialog = ({
    schoolSlug,
    lessonUuid,
    lessonLabel,
    triggerClassName,
    idPrefix,
    trigger,
    title,
    description,
    fieldLabel,
    placeholder,
    confirm,
    successMessage,
    successLink,
    errorMessage,
    action,
    menu,
}: LessonOutcomeDialogProps) => {
    const router = useRouter();
    const [ownOpen, setOwnOpen] = useState(false);
    const open = menu?.open ?? ownOpen;
    const setOpen = menu?.onOpenChange ?? setOwnOpen;
    const [note, setNote] = useState('');
    const [pending, startTransition] = useTransition();

    const noteFieldId = `${idPrefix}-${lessonUuid}`;

    const handleConfirm = () => {
        startTransition(async () => {
            const result = await action(schoolSlug, lessonUuid, note);

            if (result.success) {
                toast.success(result.message ?? successMessage, {
                    action: successLink && {
                        label: successLink.label,
                        onClick: () => router.push(successLink.href),
                    },
                });
                setNote('');
                setOpen(false);
            } else {
                toast.error(result.message ?? errorMessage);
            }
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {!menu && (
                <DialogTrigger asChild>
                    <Button
                        type="button"
                        variant={trigger.variant}
                        size="xs"
                        icon={trigger.icon}
                        className={triggerClassName}
                    >
                        {trigger.label}
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent onCloseAutoFocus={menu?.onCloseAutoFocus}>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <p className="font-bold">{lessonLabel}</p>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                <div className="space-y-2">
                    <Label htmlFor={noteFieldId}>{fieldLabel}</Label>
                    <Textarea
                        id={noteFieldId}
                        value={note}
                        maxLength={1200}
                        rows={4}
                        placeholder={placeholder}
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
                        variant={confirm.variant}
                        icon={confirm.icon}
                        loading={pending}
                        onClick={handleConfirm}
                    >
                        {pending ? confirm.pendingLabel : confirm.label}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
