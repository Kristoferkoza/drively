'use client';

import { useState, type TransitionStartFunction } from 'react';

import { SlidersHorizontal } from 'lucide-react';
import { debounce, parseAsString, useQueryState } from 'nuqs';

import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';

import {
    accessOptions,
    roleOptions,
    sortByOptions,
    statusOptions,
} from '../lib/constants';

interface StaffListFiltersProps {
    startTransition: TransitionStartFunction;
}

export const StaffListFilters = ({
    startTransition,
}: StaffListFiltersProps) => {
    const [isOpen, setIsOpen] = useState(false);

    const [search, setSearch] = useQueryState(
        'szukaj',
        parseAsString.withDefault('').withOptions({
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        }),
    );

    const [role, setRole] = useQueryState(
        'rola',
        parseAsString
            .withDefault('')
            .withOptions({ shallow: false, startTransition }),
    );

    const [sortBy, setSortBy] = useQueryState(
        'sortowanie',
        parseAsString
            .withDefault('name-asc')
            .withOptions({ shallow: false, startTransition }),
    );

    const [status, setStatus] = useQueryState(
        'status',
        parseAsString
            .withDefault('')
            .withOptions({ shallow: false, startTransition }),
    );

    const [access, setAccess] = useQueryState(
        'dostep',
        parseAsString
            .withDefault('')
            .withOptions({ shallow: false, startTransition }),
    );

    const activeFiltersCount = [status, access].filter(Boolean).length;

    const clearSheetFilters = () => {
        void setStatus('');
        void setAccess('');
    };

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <Label htmlFor="staff-search" className="sr-only">
                    Szukaj pracownika
                </Label>
                <SearchInput
                    id="staff-search"
                    placeholder="Szukaj pracownika..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full max-w-90"
                />
            </div>

            <div className="flex min-w-0 items-center gap-2">
                <SingleSelect
                    label="Rola"
                    placeholder="Wybierz rolę"
                    showLabel={false}
                    options={roleOptions}
                    value={role}
                    onValueChange={setRole}
                    containerClassName="min-w-0 flex-1"
                    triggerClassName="min-w-0 overflow-hidden"
                />

                <SingleSelect
                    label="Sortowanie"
                    showLabel={false}
                    showClearOption={false}
                    options={sortByOptions}
                    value={sortBy}
                    onValueChange={setSortBy}
                    containerClassName="w-42"
                />

                <Sheet open={isOpen} onOpenChange={setIsOpen}>
                    <SheetTrigger asChild>
                        <Button
                            variant="outline"
                            size="circle"
                            className="relative shrink-0"
                        >
                            <SlidersHorizontal className="size-4 shrink-0" />
                            {activeFiltersCount > 0 && (
                                <span className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-xs">
                                    {activeFiltersCount}
                                </span>
                            )}
                        </Button>
                    </SheetTrigger>

                    <SheetContent>
                        <SheetHeader>
                            <SheetTitle>Filtry</SheetTitle>
                        </SheetHeader>

                        <div className="mt-4 space-y-4">
                            <SingleSelect
                                label="Status"
                                placeholder="Wybierz status"
                                options={statusOptions}
                                value={status}
                                onValueChange={setStatus}
                                containerClassName="w-full"
                            />

                            <SingleSelect
                                label="Dostęp"
                                placeholder="Wybierz poziom dostępu"
                                options={accessOptions}
                                value={access}
                                onValueChange={setAccess}
                                containerClassName="w-full"
                            />

                            <Button
                                type="button"
                                variant="outline"
                                className="w-full"
                                onClick={clearSheetFilters}
                                disabled={activeFiltersCount === 0}
                            >
                                Wyczyść dodatkowe filtry
                            </Button>
                        </div>
                    </SheetContent>
                </Sheet>
            </div>
        </div>
    );
};
