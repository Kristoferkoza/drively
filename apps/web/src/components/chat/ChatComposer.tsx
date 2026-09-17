'use client';

import { useState, type ReactNode } from 'react';

import { Send } from 'lucide-react';

import { ErrorBox } from '@/components/ErrorBox';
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
