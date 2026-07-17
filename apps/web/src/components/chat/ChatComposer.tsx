'use client';

import { useState, type ReactNode } from 'react';

import { Send } from 'lucide-react';

import { ErrorBox } from '@/components/ErrorBox';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

interface ChatComposerProps {
    formAction: (formData: FormData) => void;
    pending: boolean;
    disabled?: boolean;
    disabledNote?: string;
    errorMessage?: string;
    children?: ReactNode;
}

/**
 * Chat message composer form, shared by the student and the school.
 * The caller supplies the server action (`useActionState`) and the hidden
 * inputs identifying the thread (e.g. `courseUuid` or
 * `schoolUuid`+`enrollmentUuid`) through `children`.
 *
 * The textarea is CONTROLLED: React 19 resets uncontrolled fields after
 * every form action completes (including on error), and the content must
 * survive a failed send. Clearing on success is up to the caller, which
 * remounts the component via `key`.
 */
export const ChatComposer = ({
    formAction,
    pending,
    disabled = false,
    disabledNote,
    errorMessage,
    children,
}: ChatComposerProps) => {
    const [body, setBody] = useState('');

    return (
        <form action={formAction} className="space-y-3">
            {children}

            {errorMessage && <ErrorBox>{errorMessage}</ErrorBox>}

            <Textarea
                name="body"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                maxLength={2000}
                placeholder="Napisz wiadomość..."
                disabled={disabled || pending}
                aria-label="Treść wiadomości"
            />

            <div className="flex items-center gap-3">
                <Button type="submit" disabled={disabled || pending}>
                    {pending ? (
                        <Spinner />
                    ) : (
                        <Send className="size-4" aria-hidden="true" />
                    )}
                    Wyślij
                </Button>
            </div>

            {disabled && disabledNote && (
                <p className="text-muted-foreground text-sm">{disabledNote}</p>
            )}
        </form>
    );
};
