'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmDialog } from '@/components/ConfirmDialog';

import { getGuardedNavigationHref } from '@/lib/unsaved-changes';

/**
 * Unsaved edits are never dropped silently: leaving the page, following an
 * in-app link (a tab is one) or a close routed through `confirmDiscard` asks
 * first. Render `discardDialog` beside the guarded form.
 */
export const useUnsavedChangesGuard = (dirty: boolean) => {
    const router = useRouter();
    const [discard, setDiscard] = useState<(() => void) | null>(null);

    useEffect(() => {
        if (!dirty) return;

        // The browser asks in its own words; a page cannot set the message.
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
        };
        const onClick = (event: MouseEvent) => {
            if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }
            const link =
                event.target instanceof Element
                    ? event.target.closest('a[href]')
                    : null;
            if (!(link instanceof HTMLAnchorElement)) return;

            const href = getGuardedNavigationHref(
                {
                    href: link.href,
                    target: link.target,
                    download: link.hasAttribute('download'),
                },
                window.location.href,
            );
            if (!href) return;

            // Caught on the way down, before React, so the link never starts
            // navigating; a second guarded form on the page does not ask again.
            event.preventDefault();
            event.stopImmediatePropagation();
            setDiscard(() => () => router.push(href));
        };

        window.addEventListener('beforeunload', onBeforeUnload);
        document.addEventListener('click', onClick, true);
        return () => {
            window.removeEventListener('beforeunload', onBeforeUnload);
            document.removeEventListener('click', onClick, true);
        };
    }, [dirty, router]);

    const confirmDiscard = useCallback(
        (action: () => void) => {
            if (dirty) setDiscard(() => action);
            else action();
        },
        [dirty],
    );

    const discardDialog = (
        <ConfirmDialog
            open={discard !== null}
            onOpenChange={(open) => {
                if (!open) setDiscard(null);
            }}
            variant="destructive"
            title="Odrzucić niezapisane zmiany?"
            description="To, co wpisano od ostatniego zapisu, przepadnie."
            cancelLabel="Wróć do edycji"
            confirmLabel="Odrzuć zmiany"
            onConfirm={() => discard?.()}
        />
    );

    return { confirmDiscard, discardDialog };
};
