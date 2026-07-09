'use client';

import * as React from 'react';

import { OTPInput, OTPInputContext } from 'input-otp';
import { MinusIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

const InputOTP = ({
    className,
    containerClassName,
    ...props
}: React.ComponentProps<typeof OTPInput> & {
    containerClassName?: string;
}) => {
    return (
        <OTPInput
            data-slot="input-otp"
            containerClassName={cn(
                'flex items-center gap-2 has-disabled:opacity-50',
                containerClassName,
            )}
            className={cn('disabled:cursor-not-allowed', className)}
            {...props}
        />
    );
};

const InputOTPGroup = ({
    className,
    ...props
}: React.ComponentProps<'div'>) => {
    return (
        <div
            data-slot="input-otp-group"
            className={cn('flex items-center', className)}
            {...props}
        />
    );
};

const InputOTPSlot = ({
    index,
    className,
    ...props
}: React.ComponentProps<'div'> & {
    index: number;
}) => {
    const inputOTPContext = React.useContext(OTPInputContext);
    const { char, hasFakeCaret, isActive } =
        // index to zaufany, liczbowy prop komponentu (nie dane od uzytkownika).
        // eslint-disable-next-line security/detect-object-injection
        inputOTPContext?.slots[index] ?? {};

    return (
        <div
            data-slot="input-otp-slot"
            data-active={isActive}
            className={cn(
                'border-input relative flex h-12 w-9 items-center justify-center border-y border-r bg-white text-base font-normal uppercase shadow-xs transition-all outline-none',
                'first:rounded-l-md first:border-l last:rounded-r-md',
                'dark:bg-input/30',
                'data-[active=true]:border-ring data-[active=true]:ring-ring/50 data-[active=true]:z-10 data-[active=true]:ring-[3px]',
                'aria-invalid:border-destructive data-[active=true]:aria-invalid:ring-destructive/20 data-[active=true]:aria-invalid:border-destructive',
                className,
            )}
            {...props}
        >
            {char}
            {hasFakeCaret && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="animate-caret-blink bg-foreground h-4 w-px duration-1000" />
                </div>
            )}
        </div>
    );
};

const InputOTPSeparator = ({ ...props }: React.ComponentProps<'div'>) => {
    return (
        <div data-slot="input-otp-separator" role="separator" {...props}>
            <MinusIcon className="size-4 shrink-0" />
        </div>
    );
};

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator };
