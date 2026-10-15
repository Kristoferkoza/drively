'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { Send } from 'lucide-react';

import { FieldErrorMessage } from '@/components/FieldErrorMessage';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface ChatComposerProps {
    formAction: (formData: FormData) => void;
    pending: boolean;
    disabled?: boolean;
    disabledNote?: string;
    errorMessage?: string;
    /** A message prepared for the reader to send, never sent on its own. */
    initialBody?: string;
    children?: ReactNode;
}

// The caller supplies the action and the thread's hidden inputs. The textarea
// is controlled, because React 19 resets an uncontrolled field after every form
// action, including a failed send. Clearing on success is the caller's job.
export const ChatComposer = ({
    formAction,
    pending,
    disabled = false,
    disabledNote,
    errorMessage,
    initialBody = '',
    children,
}: ChatComposerProps) => {
    const [body, setBody] = useState(initialBody);
    const bodyRef = useRef<HTMLTextAreaElement>(null);
    const errorId = useId();
    // Typing answers the refusal, so it stops being announced until the next send.
    const [editedSinceSend, setEditedSinceSend] = useState(false);
    const shownError = editedSinceSend ? undefined : errorMessage;

    // Keyed on `pending` too, so a second refusal with the same text still returns focus to the field.
    useEffect(() => {
        if (!pending && errorMessage) bodyRef.current?.focus();
    }, [pending, errorMessage]);

    return (
        <form
            action={(formData) => {
                setEditedSinceSend(false);
                formAction(formData);
            }}
            className="space-y-3"
        >
            {children}

            <div className="space-y-1">
                <Textarea
                    ref={bodyRef}
                    name="body"
                    value={body}
                    onChange={(event) => {
                        setBody(event.target.value);
                        setEditedSinceSend(true);
                    }}
                    maxLength={2000}
                    placeholder="Napisz wiadomość..."
                    disabled={disabled || pending}
                    aria-label="Treść wiadomości"
                    aria-invalid={shownError ? true : undefined}
                    aria-describedby={shownError ? errorId : undefined}
                />
                <FieldErrorMessage id={errorId} message={shownError} />
            </div>

            <div className="flex items-center gap-3">
                <Button
                    type="submit"
                    icon={Send}
                    loading={pending}
                    disabled={disabled}
                >
                    Wyślij
                </Button>
            </div>

            {disabled && disabledNote && (
                <p className="text-muted-foreground text-sm">{disabledNote}</p>
            )}
        </form>
    );
};
