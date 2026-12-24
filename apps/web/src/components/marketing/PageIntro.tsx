import type { ReactNode } from 'react';

import { Heading } from '@/components/Heading';

interface PageIntroProps {
    title: string;
    children: ReactNode;
    actions?: ReactNode;
}

/** The opening of a public page: what it is about, one paragraph and what can be done here. */
export const PageIntro = ({ title, children, actions }: PageIntroProps) => (
    <div className="max-w-3xl space-y-6 py-4 lg:py-8">
        <Heading level={1} className="leading-[1.06] text-balance sm:text-3xl">
            {title}
        </Heading>
        <p className="text-muted-foreground max-w-2xl text-lg text-pretty">
            {children}
        </p>
        {actions && (
            <div className="flex flex-col gap-3 sm:flex-row">{actions}</div>
        )}
    </div>
);
