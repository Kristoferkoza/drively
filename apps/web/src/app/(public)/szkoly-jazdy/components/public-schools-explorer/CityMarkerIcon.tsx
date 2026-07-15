import { MapPin } from 'lucide-react';

import { cn } from '@/lib/cn';

import type { PublicCity } from '../../lib/schemas';
import { getCityMarkerLabel } from './cityMapUtils';

interface CityMarkerIconProps {
    city: PublicCity;
    selected: boolean;
}

export const CityMarkerIcon = ({ city, selected }: CityMarkerIconProps) => (
    <div
        className={cn(
            'flex items-center justify-center rounded-full border-2 shadow-md transition-transform',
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
