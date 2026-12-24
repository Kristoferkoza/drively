'use client';

import type * as React from 'react';

import { SearchIcon, XIcon } from 'lucide-react';

import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '@/components/ui/input-group';

type SearchInputProps = React.ComponentProps<'input'> & {
    onClear?: () => void;
};

export const SearchInput = ({
    onClear,
    value,
    className,
    ...props
}: SearchInputProps) => {
    const hasValue = typeof value === 'string' && value.length > 0;

    return (
        <InputGroup className={className}>
            <InputGroupInput value={value} {...props} />

            <InputGroupAddon align="inline-start">
                <SearchIcon className="size-5 shrink-0" aria-hidden="true" />
            </InputGroupAddon>

            {hasValue && (
                <InputGroupAddon align="inline-end" className="pr-4">
                    <InputGroupButton
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Wyczyść wyszukiwanie"
                        onClick={onClear}
                    >
                        <XIcon className="size-5 shrink-0" />
                    </InputGroupButton>
                </InputGroupAddon>
            )}
        </InputGroup>
    );
};
