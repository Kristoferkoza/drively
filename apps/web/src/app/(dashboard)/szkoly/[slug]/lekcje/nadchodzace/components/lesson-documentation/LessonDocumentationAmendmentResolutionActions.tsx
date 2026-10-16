'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { CheckCircle2, XCircle } from 'lucide-react';

import { FieldErrorMessage } from '@/components/FieldErrorMessage';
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
import { Textarea } from '@/components/ui/textarea';

import {
    lessonEntryAmendmentResolutionPayloadSchema,
    type LessonEntryAmendmentResolutionPayload,
} from '@/lib/lesson/schemas/documentation-amendments';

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
    const [noteError, setNoteError] = useState<{ message: string } | null>(
        null,
    );
    const noteRef = useRef<HTMLTextAreaElement>(null);
    const noteId = useId();
    const errorId = `${noteId}-error`;

    // A new object per refusal, so submitting the same mistake twice still moves focus to the field.
    useEffect(() => {
        if (noteError) noteRef.current?.focus();
    }, [noteError]);
    const copy = getResolutionCopy(kind);
    const Icon = kind === 'approve' ? CheckCircle2 : XCircle;

    const submit = () => {
        const parsed = lessonEntryAmendmentResolutionPayloadSchema.safeParse({
            resolutionNote,
        });

        if (!parsed.success) {
            // Short enough for one line at 390 px, the height reserved under the field.
            setNoteError({ message: 'Najwyżej 2000 znaków.' });
            return;
        }

        setNoteError(null);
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
                        ref={noteRef}
                        value={resolutionNote}
                        rows={4}
                        placeholder={copy.notePlaceholder}
                        onChange={(event) => {
                            setResolutionNote(event.target.value);
                            setNoteError(null);
                        }}
                        aria-describedby={noteError ? errorId : undefined}
                        aria-invalid={noteError ? true : undefined}
                    />
                    <FieldErrorMessage
                        id={errorId}
                        message={noteError?.message}
                    />
                    <p className="text-muted-foreground text-xs">
                        Opcjonalna notatka jest widoczna przy korekcie i nie
                        powinna zawierać zbędnych danych wrażliwych.
                    </p>
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={pending}>
                        Anuluj
                    </AlertDialogCancel>
                    <Button
                        type="button"
                        size="sm"
                        variant={kind === 'approve' ? 'default' : 'destructive'}
                        loading={pending}
                        onClick={submit}
                    >
                        {copy.submitLabel}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
