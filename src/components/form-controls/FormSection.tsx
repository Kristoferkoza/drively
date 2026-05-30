'use client';

import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface FormSectionProps extends Omit<ComponentProps<'section'>, 'title'> {
    title?: ReactNode;
    description?: ReactNode;
    headerAction?: ReactNode;
    children: ReactNode;
}

export const FormSection = ({
    title,
    description,
    headerAction,
    className,
    children,
    ...props
}: FormSectionProps) => (
    <section className={cn('space-y-3', className)} {...props}>
        {(title || description || headerAction) && (
            <div className="flex items-center justify-between gap-3">
                <div>
                    {title ? <h3 className="font-bold">{title}</h3> : null}
                    {description ? (
                        <p className="text-muted-foreground text-sm">
                            {description}
                        </p>
                    ) : null}
                </div>
                {headerAction}
            </div>
        )}
        {children}
    </section>
);
