import { MapPin } from 'lucide-react';

import type { SearchCity } from '@/components/school-search/schemas';

import { cn } from '@/lib/cn';

import { getCityMarkerLabel } from './city-map-utils';

interface CityMarkerIconProps {
    city: SearchCity;
    selected: boolean;
}

export const CityMarkerIcon = ({ city, selected }: CityMarkerIconProps) => (
    <div
        className={cn(
            'flex items-center justify-center rounded-full border-2 transition-transform',
            selected
                ? 'bg-primary text-primary-foreground border-primary size-10 scale-110 shadow-lg'
                : 'bg-background text-primary-text border-primary/30 size-8',
        )}
    >
        <MapPin
            className={cn(selected ? 'size-5' : 'size-4')}
            aria-hidden="true"
        />
        <span className="sr-only">{getCityMarkerLabel(city)}</span>
    </div>
);
