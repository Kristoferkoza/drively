'use client';

import {
    useActionState,
    useEffect,
    useRef,
    useState,
    useTransition,
} from 'react';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import type { FormState } from '@/types/form-state';

import { useChatPolling } from './use-chat-polling';

export const DISABLED_CHAT_NOTE =
    'Kurs nie jest już aktywny, więc wątek jest tylko do odczytu.';

const initialSendState: FormState = { success: false };

interface UseChatThreadPanelOptions {
    sendAction: (prev: FormState, formData: FormData) => Promise<FormState>;
    unreadCount: number;
    markRead: () => Promise<unknown>;
}

/** Polls, sends, and marks the thread read on entry and whenever polling brings new unread messages. */
export const useChatThreadPanel = ({
    sendAction,
    unreadCount,
    markRead,
}: UseChatThreadPanelOptions) => {
    useChatPolling();

    const [sendState, sendFormAction, sendPending] = useActionState(
        sendAction,
        initialSendState,
    );
    // A new key remounts the composer and clears its controlled body after a
    // successful send; an error leaves the body untouched.
    const [composerKey, setComposerKey] = useState(0);

    // No toasts: a sent message shows up in the list right away, and an error
    // is rendered by the inline ErrorBox inside the composer.
    useFormStateToast(sendState, {
        onSuccess: () => setComposerKey((key) => key + 1),
        showSuccessToast: false,
        showErrorToast: false,
    });

    // Read through a ref: callers pass an inline closure, and a new identity on
    // every render must not mark the thread read again.
    const markReadRef = useRef(markRead);
    useEffect(() => {
        markReadRef.current = markRead;
    });

    const [, startTransition] = useTransition();
    useEffect(() => {
        if (unreadCount === 0) return;
        startTransition(() => {
            void markReadRef.current();
        });
    }, [unreadCount]);

    return {
        sendFormAction,
        sendPending,
        composerKey,
        sendError: sendState.success ? undefined : sendState.message,
    };
};
