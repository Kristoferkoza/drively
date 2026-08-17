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

/*
 * Asterisks, not dots, and not nothing.
 *
 * An empty password box reads as unfinished next to a box that shows an example
 * (owner's call, 2026-08-17). The usual guidance is against a placeholder here,
 * because a field with something in it can be mistaken for a filled one, and in
 * a password box that risk is real: the browser masks input with dots. So the
 * placeholder uses asterisks, which no browser draws while masking, and stays
 * visibly different from a password that is actually there.
 */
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
                            'cursor-pointer',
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
