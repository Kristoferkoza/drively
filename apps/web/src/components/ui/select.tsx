'use client';

import * as React from 'react';

import * as SelectPrimitive from '@radix-ui/react-select';
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

type SelectSize = 'sm' | 'default';

const SelectSizeContext = React.createContext<SelectSize>('default');

function useSelectSize() {
    return React.useContext(SelectSizeContext);
}

const Select = ({
    size = 'default',
    ...props
}: React.ComponentProps<typeof SelectPrimitive.Root> & {
    size?: SelectSize;
}) => {
    return (
        <SelectSizeContext.Provider value={size}>
            <SelectPrimitive.Root data-slot="select" {...props} />
        </SelectSizeContext.Provider>
    );
};

const SelectGroup = ({
    ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) => {
    return <SelectPrimitive.Group data-slot="select-group" {...props} />;
};

const SelectValue = ({
    ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) => {
    return <SelectPrimitive.Value data-slot="select-value" {...props} />;
};

const SelectTrigger = ({
    className,
    children,
    ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger>) => {
    const size = useSelectSize();

    return (
        <SelectPrimitive.Trigger
            data-slot="select-trigger"
            data-size={size}
            className={cn(
                "border-input data-placeholder:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex w-fit items-center justify-between rounded-md border bg-white whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 [&_svg]:pointer-events-none [&_svg]:shrink-0",
                size === 'default' &&
                    'h-12 gap-2 px-4 py-0 text-base leading-6',
                size === 'sm' && 'h-10 gap-1.5 px-3 py-0 text-sm leading-5',
                className,
            )}
            {...props}
        >
            {children}
            <SelectPrimitive.Icon asChild>
                <ChevronDownIcon
                    className={cn(
                        'shrink-0 opacity-75',
                        size === 'sm' ? 'size-4' : 'size-5',
                    )}
                />
            </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
    );
};

const SelectContent = ({
    className,
    children,
    position = 'item-aligned',
    align = 'center',
    ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) => {
    const size = useSelectSize();

    return (
        <SelectPrimitive.Portal>
            <SelectPrimitive.Content
                data-slot="select-content"
                data-size={size}
                className={cn(
                    'bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-(--radix-select-content-available-height) min-w-32 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border shadow-md',
                    position === 'popper' &&
                        'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1',
                    className,
                )}
                position={position}
                align={align}
                {...props}
            >
                <SelectScrollUpButton />
                <SelectPrimitive.Viewport
                    className={cn(
                        size === 'sm' ? 'p-0.5' : 'p-1',
                        position === 'popper' &&
                            'h-(--radix-select-trigger-height) w-full min-w-(--radix-select-trigger-width) scroll-my-1',
                    )}
                >
                    {children}
                </SelectPrimitive.Viewport>
                <SelectScrollDownButton />
            </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
    );
};

const SelectLabel = ({
    className,
    ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) => {
    const size = useSelectSize();

    return (
        <SelectPrimitive.Label
            data-slot="select-label"
            className={cn(
                size === 'sm'
                    ? 'text-muted-foreground px-2 py-1 text-xs'
                    : 'text-muted-foreground px-2 py-1.5 text-xs',
                className,
            )}
            {...props}
        />
    );
};

const SelectItem = ({
    className,
    children,
    ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) => {
    const size = useSelectSize();

    return (
        <SelectPrimitive.Item
            data-slot="select-item"
            data-size={size}
            className={cn(
                "focus:bg-accent focus:text-accent-foreground focus:ring-ring [&_svg:not([class*='text-'])]:text-muted-foreground relative flex w-full cursor-default items-center rounded-sm outline-hidden select-none focus:ring-2 focus:ring-inset data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 *:[span]:last:flex *:[span]:last:items-center",
                size === 'default' &&
                    'gap-2 px-4 py-3 text-base [&_svg:not([class*="size-"])]:size-4 *:[span]:last:gap-2',
                size === 'sm' &&
                    'gap-1.5 px-3 py-2 text-sm [&_svg:not([class*="size-"])]:size-3.5 *:[span]:last:gap-1.5',
                className,
            )}
            {...props}
        >
            <span
                data-slot="select-item-indicator"
                className={cn(
                    'absolute right-2 flex items-center justify-center',
                    size === 'sm' ? 'size-3.5' : 'size-4',
                )}
            >
                <SelectPrimitive.ItemIndicator>
                    <CheckIcon
                        className={cn(
                            'shrink-0',
                            size === 'sm' ? 'size-4' : 'size-5',
                        )}
                    />
                </SelectPrimitive.ItemIndicator>
            </span>
            <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
        </SelectPrimitive.Item>
    );
};

const SelectSeparator = ({
    className,
    ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) => {
    return (
        <SelectPrimitive.Separator
            data-slot="select-separator"
            className={cn(
                'bg-border pointer-events-none -mx-1 my-1 h-px',
                className,
            )}
            {...props}
        />
    );
};

const SelectScrollUpButton = ({
    className,
    ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) => {
    const size = useSelectSize();

    return (
        <SelectPrimitive.ScrollUpButton
            data-slot="select-scroll-up-button"
            className={cn(
                'flex cursor-default items-center justify-center',
                size === 'sm' ? 'py-0.5' : 'py-1',
                className,
            )}
            {...props}
        >
            <ChevronUpIcon
                className={cn(
                    'shrink-0',
                    size === 'sm' ? 'size-3.5' : 'size-4',
                )}
            />
        </SelectPrimitive.ScrollUpButton>
    );
};

const SelectScrollDownButton = ({
    className,
    ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) => {
    const size = useSelectSize();

    return (
        <SelectPrimitive.ScrollDownButton
            data-slot="select-scroll-down-button"
            className={cn(
                'flex cursor-default items-center justify-center',
                size === 'sm' ? 'py-0.5' : 'py-1',
                className,
            )}
            {...props}
        >
            <ChevronDownIcon
                className={cn(
                    'shrink-0',
                    size === 'sm' ? 'size-3.5' : 'size-4',
                )}
            />
        </SelectPrimitive.ScrollDownButton>
    );
};

export {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectScrollDownButton,
    SelectScrollUpButton,
    SelectSeparator,
    SelectTrigger,
    SelectValue,
};
