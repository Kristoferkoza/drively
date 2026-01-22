import { useState, type TransitionStartFunction } from 'react';

import { SlidersHorizontal } from 'lucide-react';
import { debounce, parseAsString, useQueryState } from 'nuqs';

import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
// import { Slider } from '@/components/ui/slider';

import { licenseCategories } from '@/lib/category';

export interface SchoolFiltersState {
    search: string;
    category: string;
    location: string;
    radius: number;
    sortBy: 'rating' | 'price' | 'distance';
}

interface SchoolFiltersProps {
    startTransition: TransitionStartFunction;
}

export const SchoolListFilters = ({ startTransition }: SchoolFiltersProps) => {
    const [isOpen, setIsOpen] = useState(false);

    const categoryOptions = licenseCategories.map((category) => ({
        label: `${category.name} - ${category.description}`,
        value: category.uuid,
    }));

    const sortByOptions: SelectOption[] = [
        { label: 'Oceny', value: 'rating' },
        { label: 'Cena', value: 'price' },
        { label: 'Odległość', value: 'distance' },
    ];

    const [nameQuery, setNameQuery] = useQueryState(
        'q',
        parseAsString.withDefault('').withOptions({
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        }),
    );

    const [categoryUuid, setCategoryUuid] = useQueryState(
        'enrolled',
        parseAsString
            .withDefault('')
            .withOptions({ shallow: false, startTransition }),
    );

    const [sortBy, setSortBy] = useQueryState(
        'sort',
        parseAsString
            .withDefault('rating')
            .withOptions({ shallow: false, startTransition }),
    );

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <Label htmlFor="name" className="sr-only">
                    Nazwa szkoły
                </Label>
                <SearchInput
                    id="name"
                    placeholder="Szukaj szkoły jazdy..."
                    value={nameQuery}
                    onChange={(e) => setNameQuery(e.target.value)}
                    className="w-full max-w-90 min-w-50"
                />
            </div>

            <div className="flex gap-2">
                <SingleSelect
                    label="Kategoria"
                    showLabel={false}
                    showClearOption={false}
                    options={categoryOptions}
                    value={sortBy}
                    onValueChange={setSortBy}
                />

                <SingleSelect
                    label="Sortowanie"
                    showLabel={false}
                    showClearOption={false}
                    options={sortByOptions}
                    value={categoryUuid}
                    onValueChange={setCategoryUuid}
                    containerClassName="w-35"
                />

                <Sheet open={isOpen} onOpenChange={setIsOpen}>
                    <SheetTrigger asChild>
                        <Button
                            variant="outline"
                            size="circle"
                            className="relative shrink-0"
                        >
                            <SlidersHorizontal className="size-4 shrink-0" />
                            {/* {activeFiltersCount > 0 && (
                                <span className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-xs">
                                    {activeFiltersCount}
                                </span>
                            )} */}
                        </Button>
                    </SheetTrigger>
                    <SheetContent>
                        <SheetHeader>
                            <SheetTitle>Filtry</SheetTitle>
                        </SheetHeader>
                        {/* <div className="mt-6 space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Lokalizacja
                                </label>
                                <div className="relative">
                                    <MapPin className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                                    <Input
                                        placeholder="Wpisz adres lub miasto..."
                                        value={filters.location}
                                        onChange={(e) =>
                                            updateFilter(
                                                'location',
                                                e.target.value,
                                            )
                                        }
                                        className="pl-10"
                                    />
                                    {filters.location && (
                                        <button
                                            onClick={() =>
                                                updateFilter('location', '')
                                            }
                                            className="absolute top-1/2 right-3 -translate-y-1/2"
                                        >
                                            <X className="text-muted-foreground h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium">
                                        Promień wyszukiwania
                                    </label>
                                    <span className="text-muted-foreground text-sm">
                                        {filters.radius} km
                                    </span>
                                </div>
                                <Slider
                                    value={[filters.radius]}
                                    onValueChange={([value]) =>
                                        updateFilter('radius', value)
                                    }
                                    min={5}
                                    max={50}
                                    step={5}
                                    className="w-full"
                                />
                                <div className="text-muted-foreground flex justify-between text-xs">
                                    <span>5 km</span>
                                    <span>50 km</span>
                                </div>
                            </div>

                            <Button
                                className="w-full"
                                onClick={() => setIsOpen(false)}
                            >
                                Zastosuj filtry
                            </Button>
                        </div> */}
                    </SheetContent>
                </Sheet>
            </div>
        </div>
    );
};
