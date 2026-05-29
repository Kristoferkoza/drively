import {
    Bike,
    Bus,
    Car,
    TramFront,
    Truck,
    type LucideIcon,
} from 'lucide-react';

export const LICENSE_CATEGORY_ICONS = {
    bike: Bike,
    car: Car,
    truck: Truck,
    bus: Bus,
    tram: TramFront,
} satisfies Record<string, LucideIcon>;
