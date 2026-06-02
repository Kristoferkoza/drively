import type { ReactNode } from 'react';

export const SchoolInfoEmptyValue = ({ children }: { children: ReactNode }) => (
    <span className="text-muted-foreground text-sm">{children}</span>
);
