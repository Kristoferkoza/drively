import type { ReactNode } from 'react';

export const ProfilePaymentsEmptyState = ({
    children,
}: {
    children: ReactNode;
}) => (
    <div className="text-muted-foreground rounded-lg border border-dashed p-6 text-sm">
        {children}
    </div>
);
