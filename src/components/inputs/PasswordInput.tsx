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

export const PasswordInput = ({ ...props }: React.ComponentProps<'input'>) => {
    const [showPassword, setShowPassword] = useState(false);

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        setShowPassword((prev) => !prev);
    };

    const ToggleIcon = showPassword ? Eye : EyeOff;
    const toggleLabel = showPassword ? 'Ukryj hasło' : 'Pokaż hasło';

    return (
        <div className="w-full">
            <InputGroup>
                <InputGroupInput
                    type={showPassword ? 'text' : 'password'}
                    aria-label={props.placeholder}
                    {...props}
                />
                <InputGroupAddon>
                    <LockIcon className="size-5" aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupAddon align="inline-end">
                    <InputGroupButton
                        aria-label={toggleLabel}
                        className={cn(
                            'cursor-pointer',
                            props.disabled && 'opacity-50',
                        )}
                        onClick={handleClick}
                    >
                        <ToggleIcon className="size-5" aria-hidden="true" />
                    </InputGroupButton>
                </InputGroupAddon>
            </InputGroup>
            {/* <IconInput
                type={showPassword ? 'text' : 'password'}
                startIcon={<LockIcon className="size-5" aria-hidden="true" />}
                aria-label={props.placeholder}
                {...props}
            >
                <button
                    type="button"
                    className={cn(
                        'cursor-pointer',
                        props.disabled && 'opacity-50',
                    )}
                    disabled={props.disabled}
                    onClick={handleClick}
                    aria-label="Pokaż lub ukryj hasło"
                    aria-pressed={showPassword}
                >
                    <ToggleIcon className='size-5' aria-hidden="true" />
                </button>
            </IconInput> */}

            {/* ARIA Live Region */}
            {props.value && (
                <div
                    className="sr-only"
                    role="status"
                    aria-live="polite"
                    aria-atomic="true"
                >
                    {showPassword
                        ? 'Hasło jest teraz widoczne'
                        : 'Hasło jest teraz ukryte'}
                </div>
            )}
        </div>
    );
};
