/** WCAG 2.4.1 (Bypass Blocks): first focusable element on every page, targets `#main-content`. */
export const SkipLink = () => (
    <a
        href="#main-content"
        className="focus:bg-surface focus:text-foreground sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:px-4 focus:py-2 focus:font-bold focus:shadow-lg"
    >
        Przejdź do treści
    </a>
);
