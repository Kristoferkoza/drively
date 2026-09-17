'use client';

import type { ReactNode } from 'react';

import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';

import { cn } from '@/lib/cn';

export type BookableSlotGenerationDayAccordionTone =
    'default' | 'danger' | 'warning';

interface BookableSlotGenerationDayAccordionProps {
    children: ReactNode;
    className?: string;
    defaultValue: string[];
}

const getItemToneClassName = (tone: BookableSlotGenerationDayAccordionTone) => {
    switch (tone) {
        case 'danger':
            return 'border-destructive/40 bg-destructive/5';
        case 'warning':
            return 'border-yellow-500/40 bg-yellow-500/8';
        case 'default':
            return 'border-border bg-card';
        default: {
            const _exhaustive: never = tone;
            return _exhaustive;
        }
    }
};

const getPillToneClassName = (tone: BookableSlotGenerationDayAccordionTone) => {
    switch (tone) {
        case 'danger':
            return 'border-destructive/30 bg-destructive/10 text-danger-text';
        case 'warning':
            return 'border-yellow-500/30 bg-yellow-500/15 text-warning-text';
        case 'default':
            return 'border-border bg-background text-muted-foreground';
        default: {
            const _exhaustive: never = tone;
            return _exhaustive;
        }
    }
};

export const BookableSlotGenerationDayAccordion = ({
    children,
    className,
    defaultValue,
}: BookableSlotGenerationDayAccordionProps) => (
    <Accordion
        type="multiple"
        defaultValue={defaultValue}
        className={cn('mt-4 grid gap-3', className)}
    >
        {children}
    </Accordion>
);

interface BookableSlotGenerationDayAccordionItemProps {
    children: ReactNode;
    description?: string;
    summary: ReactNode;
    title: string;
    tone?: BookableSlotGenerationDayAccordionTone;
    value: string;
}

export const BookableSlotGenerationDayAccordionItem = ({
    children,
    description,
    summary,
    title,
    tone = 'default',
    value,
}: BookableSlotGenerationDayAccordionItemProps) => (
    <AccordionItem
        value={value}
        className={cn(
            'rounded-lg px-0 transition-colors',
            getItemToneClassName(tone),
        )}
    >
        <AccordionTrigger className="bg-muted/20 hover:bg-muted/40 data-[state=open]:border-border/70 data-[state=open]:bg-muted/30 border-b border-transparent px-4 py-3 hover:no-underline">
            <div className="flex flex-1 flex-col gap-2 text-left sm:flex-row sm:items-center sm:justify-between">
                <div className="grid gap-1">
                    <span>{title}</span>
                    {description && (
                        <span className="text-muted-foreground text-xs leading-snug font-normal">
                            {description}
                        </span>
                    )}
                </div>
                {summary}
            </div>
        </AccordionTrigger>
        <AccordionContent className="bg-background/80 p-0">
            {children}
        </AccordionContent>
    </AccordionItem>
);

interface BookableSlotGenerationDayAccordionPillProps {
    children: ReactNode;
    tone?: BookableSlotGenerationDayAccordionTone;
}

export const BookableSlotGenerationDayAccordionPill = ({
    children,
    tone = 'default',
}: BookableSlotGenerationDayAccordionPillProps) => (
    <span
        className={cn(
            'rounded-full border px-2 py-0.5 text-xs font-bold',
            getPillToneClassName(tone),
        )}
    >
        {children}
    </span>
);
