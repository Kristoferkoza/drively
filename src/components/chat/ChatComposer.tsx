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
 * Formularz wysylki wiadomosci czatu, wspolny dla kursanta i szkoly.
 * Wolajacy dostarcza akcje serwerowa (`useActionState`) oraz hidden inputy
 * identyfikujace watek (np. `courseUuid` albo `schoolUuid`+`enrollmentUuid`)
 * przez `children`.
 *
 * Textarea jest KONTROLOWANA: React 19 resetuje niekontrolowane pola po
 * kazdym zakonczeniu form action (takze przy bledzie), a tresc ma przezyc
 * nieudana wysylke. Czyszczenie po sukcesie robi wolajacy, remountujac
 * komponent przez `key`.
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
