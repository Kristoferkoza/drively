'use client';

import { useState } from 'react';

import { Eye, EyeOff, LockIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '../ui/input-group';

// The placeholder uses asterisks, which no browser draws while masking, so it
// cannot be mistaken for a filled field the way dots would be.
const MASKED_PLACEHOLDER = '********';

export const PasswordInput = ({
    placeholder = MASKED_PLACEHOLDER,
    ...props
}: React.ComponentProps<'input'>) => {
    const [showPassword, setShowPassword] = useState(false);

    const ToggleIcon = showPassword ? Eye : EyeOff;
    const toggleLabel = showPassword ? 'Ukryj hasło' : 'Pokaż hasło';

    return (
        <div className="w-full">
            <InputGroup>
                <InputGroupInput
                    type={showPassword ? 'text' : 'password'}
                    placeholder={placeholder}
                    {...props}
                />

                <InputGroupAddon>
                    <LockIcon className="size-4 shrink-0" aria-hidden="true" />
                </InputGroupAddon>

                <InputGroupAddon align="inline-end">
                    <InputGroupButton
                        type="button"
                        aria-label={toggleLabel}
                        aria-pressed={showPassword}
                        className={cn(
                            // Tall enough already, eight pixels too narrow: the
                            // addon stretches the height, nothing stretches the
                            // width.
                            'cursor-pointer max-sm:min-w-11',
                            props.disabled && 'opacity-50',
                        )}
                        onClick={() => setShowPassword((prev) => !prev)}
                        disabled={props.disabled}
                    >
                        <ToggleIcon
                            className="size-5 shrink-0"
                            aria-hidden="true"
                        />
                    </InputGroupButton>
                </InputGroupAddon>
            </InputGroup>

            {/* SR-only announcement (only meaningful when field has content) */}
            <div
                className="sr-only"
                role="status"
                aria-live="polite"
                aria-atomic="true"
            >
                {props.value
                    ? showPassword
                        ? 'Hasło jest teraz widoczne'
                        : 'Hasło jest teraz ukryte'
                    : ''}
            </div>
        </div>
    );
};
