'use client';

import * as React from 'react';

import { pl } from 'date-fns/locale';
import {
    ChevronDownIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
} from 'lucide-react';
import {
    DayPicker,
    getDefaultClassNames,
    type DayButton,
} from 'react-day-picker';

import { Button, buttonVariants } from '@/components/ui/button';
import { polishCalendarLabels } from '@/components/ui/calendar-labels';

import { cn } from '@/lib/cn';
import { formatIsoDate } from '@/lib/formatters/date';

const Calendar = ({
    className,
    classNames,
    showOutsideDays = true,
    components,
    ...props
}: React.ComponentProps<typeof DayPicker>) => {
    const defaultClassNames = getDefaultClassNames();

    return (
        <DayPicker
            showOutsideDays={showOutsideDays}
            locale={pl}
            className={cn(
                'group/calendar bg-background p-3 [--cell-size:--spacing(10)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent sm:[--cell-size:--spacing(9)]',
                String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
                String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
                className,
            )}
            classNames={{
                root: cn('w-full max-w-full sm:w-fit', defaultClassNames.root),
                months: cn(
                    'relative flex flex-col gap-4 md:flex-row',
                    defaultClassNames.months,
                ),
                month: cn(
                    'flex w-full min-w-0 flex-col gap-4',
                    defaultClassNames.month,
                ),
                nav: cn(
                    'pointer-events-none absolute inset-x-0 top-0 z-10 flex h-(--cell-size) w-full items-center justify-between gap-1',
                    defaultClassNames.nav,
                ),
                button_previous: cn(
                    buttonVariants({ variant: 'ghost' }),
                    'pointer-events-auto size-(--cell-size) p-0 select-none aria-disabled:opacity-50 focus-visible:z-20',
                    defaultClassNames.button_previous,
                ),
                button_next: cn(
                    buttonVariants({ variant: 'ghost' }),
                    'pointer-events-auto size-(--cell-size) p-0 select-none aria-disabled:opacity-50 focus-visible:z-20',
                    defaultClassNames.button_next,
                ),
                month_caption: cn(
                    'relative z-0 flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)',
                    defaultClassNames.month_caption,
                ),
                caption_label: cn(
                    'text-foreground text-sm font-bold select-none',
                    defaultClassNames.caption_label,
                ),
                month_grid: cn(
                    'w-full border-collapse',
                    defaultClassNames.month_grid,
                ),
                weekdays: cn('flex', defaultClassNames.weekdays),
                weekday: cn(
                    'flex-1 rounded-md text-[0.8rem] font-normal text-muted-foreground select-none',
                    defaultClassNames.weekday,
                ),
                week: cn('mt-2 flex w-full', defaultClassNames.week),
                day: cn(
                    'group/day relative aspect-square h-full w-full p-0 text-sm text-center select-none',
                    defaultClassNames.day,
                ),
                range_start: cn(
                    'rounded-l-md bg-accent dark:bg-primary/25',
                    defaultClassNames.range_start,
                ),
                range_middle: cn(
                    'rounded-none',
                    defaultClassNames.range_middle,
                ),
                range_end: cn(
                    'rounded-r-md bg-accent dark:bg-primary/25',
                    defaultClassNames.range_end,
                ),
                today: cn(
                    'rounded-full bg-accent text-accent-foreground data-[selected=true]:rounded-none',
                    defaultClassNames.today,
                ),
                outside: cn(
                    'text-muted-foreground aria-selected:text-muted-foreground',
                    defaultClassNames.outside,
                ),
                disabled: cn(
                    'text-muted-foreground opacity-50',
                    defaultClassNames.disabled,
                ),
                hidden: cn('invisible', defaultClassNames.hidden),
                ...classNames,
            }}
            components={{
                Root: ({ className, rootRef, ...props }) => {
                    return (
                        <div
                            data-slot="calendar"
                            ref={rootRef}
                            className={cn(className)}
                            {...props}
                        />
                    );
                },
                Chevron: ({ className, orientation, ...props }) => {
                    if (orientation === 'left') {
                        return (
                            <ChevronLeftIcon
                                className={cn(
                                    'size-5 shrink-0 stroke-current',
                                    className,
                                )}
                                {...props}
                            />
                        );
                    }

                    if (orientation === 'right') {
                        return (
                            <ChevronRightIcon
                                className={cn(
                                    'size-5 shrink-0 stroke-current',
                                    className,
                                )}
                                {...props}
                            />
                        );
                    }

                    return (
                        <ChevronDownIcon
                            className={cn(
                                'size-5 shrink-0 stroke-current',
                                className,
                            )}
                            {...props}
                        />
                    );
                },
                DayButton: CalendarDayButton,
                ...components,
            }}
            {...props}
            labels={{ ...polishCalendarLabels, ...props.labels }}
        />
    );
};

const CalendarDayButton = ({
    className,
    day,
    modifiers,
    ...props
}: React.ComponentProps<typeof DayButton>) => {
    const defaultClassNames = getDefaultClassNames();

    const ref = React.useRef<HTMLButtonElement>(null);
    React.useEffect(() => {
        if (modifiers.focused) ref.current?.focus();
    }, [modifiers.focused]);

    return (
        <Button
            ref={ref}
            variant="ghost"
            size="circle"
            data-day={formatIsoDate(day.date)}
            data-selected-single={
                modifiers.selected &&
                !modifiers.range_start &&
                !modifiers.range_end &&
                !modifiers.range_middle
            }
            data-range-start={modifiers.range_start}
            data-range-end={modifiers.range_end}
            data-range-middle={modifiers.range_middle}
            className={cn(
                'group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:focus-ring data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:bg-accent dark:data-[range-middle=true]:bg-primary/25 data-[range-middle=true]:text-accent-foreground dark:data-[range-middle=true]:text-foreground data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-accent-foreground flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 leading-none font-normal group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 data-[range-end=true]:rounded-md data-[range-end=true]:rounded-r-md data-[range-end=true]:font-bold data-[range-middle=true]:rounded-none data-[range-start=true]:rounded-md data-[range-start=true]:rounded-l-md data-[range-start=true]:font-bold data-[selected-single=true]:font-bold [&>span]:text-xs [&>span]:opacity-70',
                defaultClassNames.day,
                // A pseudo-element: the `[&>span]` rule above would dim a span to 70%.
                modifiers.marked && [
                    'relative after:absolute after:bottom-1 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full',
                    modifiers.selected
                        ? 'after:bg-primary-foreground'
                        : 'after:bg-primary',
                ],
                className,
            )}
            {...props}
        />
    );
};

export { Calendar };
