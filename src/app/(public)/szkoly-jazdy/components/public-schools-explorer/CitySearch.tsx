import { useState } from 'react';

import { Check, ChevronsUpDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import { cn } from '@/lib/cn';

import type { PublicCity } from '../../lib/schemas';
import type { CitySelectHandler } from './types';

interface CitySearchProps {
    cities: PublicCity[];
    selectedCity: PublicCity | null;
    onSelectCity: CitySelectHandler;
}

export const CitySearch = ({
    cities,
    selectedCity,
    onSelectCity,
}: CitySearchProps) => {
    const [open, setOpen] = useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between sm:w-80"
                >
                    <span className="truncate text-left">
                        {selectedCity ? selectedCity.city : 'Szukaj miasta'}
                    </span>
                    <ChevronsUpDown
                        className="text-muted-foreground size-4 shrink-0"
                        aria-hidden="true"
                    />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-(--radix-popover-trigger-width) p-0">
                <Command>
                    <CommandInput placeholder="Szukaj miasta" />
                    <CommandList>
                        <CommandEmpty>
                            Nie znaleźliśmy takiego miasta.
                        </CommandEmpty>
                        <CommandGroup>
                            {cities.map((city) => (
                                <CommandItem
                                    key={city.citySlug}
                                    value={`${city.city} ${city.citySlug}`}
                                    onSelect={() => {
                                        onSelectCity(city);
                                        setOpen(false);
                                    }}
                                >
                                    <Check
                                        className={cn(
                                            'size-4',
                                            selectedCity?.citySlug ===
                                                city.citySlug
                                                ? 'opacity-100'
                                                : 'opacity-0',
                                        )}
                                        aria-hidden="true"
                                    />
                                    <span className="min-w-0 flex-1 truncate">
                                        {city.city}
                                    </span>
                                    <span className="text-muted-foreground text-xs">
                                        {city.schoolCount} szk.
                                    </span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
};
