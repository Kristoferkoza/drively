'use client';

import type * as React from 'react';

import { Switch as SwitchPrimitive } from 'radix-ui';

import { cn } from '@/lib/cn';

const Switch = ({
    className,
    size = 'default',
    ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
    size?: 'sm' | 'default';
}) => {
    return (
        <SwitchPrimitive.Root
            data-slot="switch"
            data-size={size}
            className={cn(
                // The drawn switch is 18 by 32 px, which is the size a switch
                // should look. On a phone the reach around it grows to 44 by 44
                // without moving anything: the label beside it only carries the
                // target when it has no description under it, and a described
                // row left the control itself the only thing to aim at.
                'relative max-sm:after:absolute max-sm:after:-inset-x-[6px] max-sm:after:-inset-y-[13px] max-sm:after:content-[""]',
                'peer data-[state=checked]:bg-primary data-[state=unchecked]:bg-input focus-visible:border-ring focus-visible:focus-ring dark:data-[state=unchecked]:bg-input/80 group/switch inline-flex shrink-0 items-center rounded-full border border-transparent transition-all outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-[1.15rem] data-[size=default]:w-8 data-[size=sm]:h-3.5 data-[size=sm]:w-6',
                className,
            )}
            {...props}
        >
            <SwitchPrimitive.Thumb
                data-slot="switch-thumb"
                className={cn(
                    'bg-background dark:data-[state=unchecked]:bg-foreground dark:data-[state=checked]:bg-primary-foreground pointer-events-none block rounded-full ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0',
                )}
            />
        </SwitchPrimitive.Root>
    );
};

export { Switch };
