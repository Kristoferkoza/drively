let lastFocused: HTMLElement | null = null;

if (typeof document !== 'undefined') {
    document.addEventListener('focusin', (event) => {
        if (event.target instanceof HTMLElement) lastFocused = event.target;
    });
}

export const getLastFocused = () => lastFocused;

// Whoever opened a dialog. A button disabled while the dialog's data loads has
// already dropped focus to <body>, so the last element that held it counts.
export const pickOpener = <T>(
    active: T | null,
    body: T | null,
    last: T | null,
) => (active && active !== body ? active : last);

// Radix returns focus to a dialog's trigger; a dialog opened from state has
// none, so its closing handler hands focus back to whoever opened it.
export const restoreFocus = (
    event: Pick<Event, 'preventDefault'>,
    opener: Pick<HTMLElement, 'focus' | 'isConnected'> | null,
) => {
    if (!opener?.isConnected) return;
    event.preventDefault();
    opener.focus();
};
