'use client';

import * as React from 'react';

import * as TooltipPrimitive from '@radix-ui/react-tooltip';

import { cn } from '@/lib/cn';

const TooltipProvider = ({
    delayDuration = 200,
    ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) => {
    return (
        <TooltipPrimitive.Provider
            data-slot="tooltip-provider"
            delayDuration={delayDuration}
            {...props}
        />
    );
};

const Tooltip = ({
    ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) => {
    return (
        <TooltipProvider>
            <TooltipPrimitive.Root data-slot="tooltip" {...props} />
        </TooltipProvider>
    );
};

const TooltipTrigger = ({
    ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) => {
    return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
};

const TooltipContent = ({
    className,
    sideOffset = 4,
    children,
    ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) => {
    return (
        <TooltipPrimitive.Portal>
            <TooltipPrimitive.Content
                data-slot="tooltip-content"
                sideOffset={sideOffset}
                className={cn(
                    'z-50 w-fit max-w-80 origin-(--radix-tooltip-content-transform-origin) rounded-md border border-gray-800 bg-gray-900 px-3 py-2 text-xs leading-5 text-white shadow-lg',
                    'animate-in fade-in-0 zoom-in-95 duration-150',
                    'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
                    'data-[side=bottom]:slide-in-from-top-1.5',
                    'data-[side=left]:slide-in-from-right-1.5',
                    'data-[side=right]:slide-in-from-left-1.5',
                    'data-[side=top]:slide-in-from-bottom-1.5',
                    className,
                )}
                {...props}
            >
                {children}
                <TooltipPrimitive.Arrow
                    className="fill-gray-900"
                    width={10}
                    height={6}
                />
            </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
    );
};

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
