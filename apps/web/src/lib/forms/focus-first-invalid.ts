const FOCUSABLE =
    'button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Moves focus to the first invalid control of `root` in reading order and
 * brings it to the middle of the view. The label of a select carries
 * `aria-invalid` too, so only something that can take focus counts.
 */
export const focusFirstInvalidControl = (root: ParentNode | null) => {
    const control = [
        ...(root?.querySelectorAll<HTMLElement>('[aria-invalid="true"]') ?? []),
    ].find(
        (element) =>
            element.matches(FOCUSABLE) && !element.matches(':disabled'),
    );
    if (!control) return;

    control.focus({ preventScroll: true });
    control.scrollIntoView({ block: 'center' });
};
