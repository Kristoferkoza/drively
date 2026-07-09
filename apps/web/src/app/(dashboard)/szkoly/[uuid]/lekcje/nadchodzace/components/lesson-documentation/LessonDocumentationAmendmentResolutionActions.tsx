'use client';

import { useId, useState } from 'react';

import { CheckCircle2, XCircle } from 'lucide-react';

import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import {
    lessonEntryAmendmentResolutionPayloadSchema,
    type LessonEntryAmendmentResolutionPayload,
} from '@/lib/lesson/documentation-schemas';

type ResolutionKind = 'approve' | 'reject';

const getResolutionCopy = (kind: ResolutionKind) => {
    if (kind === 'approve') {
        return {
            buttonLabel: 'Zatwierdź',
            title: 'Zatwierdzić korektę?',
            description: [
                'Po zatwierdzeniu nowa wartość zostanie zastosowana do oficjalnego wpisu.',
                'Operacja zostanie zapisana w historii zmian dokumentacji.',
            ].join(' '),
            noteLabel: 'Notatka rozstrzygnięcia',
            notePlaceholder:
                'Np. zatwierdzono po weryfikacji dokumentów pojazdu.',
            submitLabel: 'Zatwierdź korektę',
        };
    }

    return {
        buttonLabel: 'Odrzuć',
        title: 'Odrzucić korektę?',
        description: [
            'Odrzucenie nie zmieni oficjalnego wpisu.',
            'Decyzja zostanie zapisana w historii zmian dokumentacji.',
        ].join(' '),
        noteLabel: 'Uzasadnienie odrzucenia',
        notePlaceholder: 'Np. wpis źródłowy jest zgodny z kartą jazd.',
        submitLabel: 'Odrzuć korektę',
    };
};

export const LessonDocumentationAmendmentResolutionActions = ({
    pending,
    onApprove,
    onReject,
}: {
    pending: boolean;
    onApprove: (payload: LessonEntryAmendmentResolutionPayload) => void;
    onReject: (payload: LessonEntryAmendmentResolutionPayload) => void;
}) => {
    return (
        <div className="flex flex-wrap gap-2">
            <ResolutionDialog
                kind="approve"
                pending={pending}
                onSubmit={onApprove}
            />
            <ResolutionDialog
                kind="reject"
                pending={pending}
                onSubmit={onReject}
            />
        </div>
    );
};

const ResolutionDialog = ({
    kind,
    pending,
    onSubmit,
}: {
    kind: ResolutionKind;
    pending: boolean;
    onSubmit: (payload: LessonEntryAmendmentResolutionPayload) => void;
}) => {
    const [open, setOpen] = useState(false);
    const [resolutionNote, setResolutionNote] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const noteId = useId();
    const errorId = useId();
    const copy = getResolutionCopy(kind);
    const Icon = kind === 'approve' ? CheckCircle2 : XCircle;

    const submit = () => {
        const parsed = lessonEntryAmendmentResolutionPayloadSchema.safeParse({
            resolutionNote,
        });

        if (!parsed.success) {
            setErrorMessage(
                'Notatka rozstrzygnięcia może mieć maksymalnie 2000 znaków.',
            );
            return;
        }

        setErrorMessage('');
        setOpen(false);
        setResolutionNote('');
        onSubmit(parsed.data);
    };

    return (
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger asChild>
                <Button
                    type="button"
                    size="sm"
                    variant={kind === 'approve' ? 'default' : 'outline'}
                    disabled={pending}
                >
                    <Icon className="size-4" aria-hidden="true" />
                    {copy.buttonLabel}
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{copy.title}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {copy.description}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="space-y-2">
                    <Label htmlFor={noteId} className="text-sm">
                        {copy.noteLabel}
                    </Label>
                    <Textarea
                        id={noteId}
                        value={resolutionNote}
                        rows={4}
                        placeholder={copy.notePlaceholder}
                        onChange={(event) =>
                            setResolutionNote(event.target.value)
                        }
                        aria-describedby={errorMessage ? errorId : undefined}
                        aria-invalid={Boolean(errorMessage)}
                    />
                    <p className="text-muted-foreground text-xs">
                        Opcjonalna notatka jest widoczna przy korekcie i nie
                        powinna zawierać zbędnych danych wrażliwych.
                    </p>
                    {errorMessage ? (
                        <p
                            id={errorId}
                            className="text-destructive text-xs"
                            role="alert"
                        >
                            {errorMessage}
                        </p>
                    ) : null}
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={pending}>
                        Anuluj
                    </AlertDialogCancel>
                    <Button
                        type="button"
                        size="sm"
                        variant={kind === 'approve' ? 'default' : 'destructive'}
                        disabled={pending}
                        onClick={submit}
                    >
                        {pending ? <Spinner /> : null}
                        {copy.submitLabel}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
