import { LocateFixed, MapPinOff } from 'lucide-react';

import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { LOCATION_RADIUS_OPTIONS } from '../../lib/filterOptions';
import type {
    SchoolSearchActions,
    SchoolSearchFilters,
    SchoolSearchFlags,
} from '../../lib/filterTypes';

interface LocationFilterSectionProps {
    actions: SchoolSearchActions;
    filters: SchoolSearchFilters;
    flags: SchoolSearchFlags;
}

export const LocationFilterSection = ({
    actions,
    filters,
    flags,
}: LocationFilterSectionProps) => (
    <div className="space-y-3 rounded-lg border p-3">
        <div className="space-y-1">
            <p className="text-sm font-bold">Odległość od Ciebie</p>
            <p className="text-muted-foreground text-xs">
                Użyj lokalizacji urządzenia, aby zobaczyć szkoły w wybranym
                promieniu i sortować po odległości.
            </p>
        </div>

        <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={actions.requestLocation}
            disabled={flags.isLocating}
        >
            {flags.isLocating ? (
                <Spinner />
            ) : (
                <LocateFixed className="size-4" aria-hidden="true" />
            )}
            Użyj mojej lokalizacji
        </Button>

        {flags.hasLocationFilter && (
            <div className="space-y-3">
                <SingleSelect
                    label="Promień wyszukiwania"
                    options={LOCATION_RADIUS_OPTIONS}
                    value={filters.promienKm || '10'}
                    onValueChange={actions.setRadius}
                    showClearOption={false}
                />

                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={actions.clearLocationFilter}
                >
                    <MapPinOff className="size-4" aria-hidden="true" />
                    Wyczyść lokalizację
                </Button>
            </div>
        )}

        {flags.locationError && (
            <p className="text-destructive text-xs">{flags.locationError}</p>
        )}
    </div>
);
