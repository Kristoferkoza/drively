import { type BadgeVariant } from '@/components/ui';
import { isValidityExpired } from '@/lib/date';

import { type Vehicle } from './api';

// One status, one label, one glyph on both platforms. Mobile used to keep its copy
// inside `VehicleRow` where nothing could import it, so the next screen that needed
// a label copied the map instead of reusing it.
type VehicleStatusBadge = {
    label: string;
    variant: BadgeVariant;
};

export const VEHICLE_STATUS: Record<Vehicle['status'], VehicleStatusBadge> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SERVICE: { label: 'Serwis', variant: 'warning' },
    RETIRED: { label: 'Wycofany', variant: 'destructive' },
};

export const VEHICLE_TRANSMISSION: Record<Vehicle['transmission'], string> = {
    MANUAL: 'Manualna',
    AUTOMATIC: 'Automatyczna',
};

// What leaving the pool does to lessons already planned on the car, said once for
// the car as it stands and once for a status the edit form has not saved yet.
const PLANNED_LESSONS: Record<Exclude<Vehicle['status'], 'ACTIVE'>, string> = {
    SERVICE: 'Jazdy już na nim zaplanowane zostają.',
    RETIRED:
        'Jazdom już na nim zaplanowanym trzeba ręcznie przypisać inny pojazd.',
};

// Both leave the lists that assign a vehicle, because `SchoolVehicle.save` derives
// `is_active` from status.
export function vehicleStatusEffect(status: Vehicle['status']): string {
    return status === 'ACTIVE'
        ? 'Po zapisie pojazd wróci na listę do wyboru przy planowaniu jazd.'
        : `Po zapisie pojazd zniknie z listy do wyboru przy planowaniu jazd. ${PLANNED_LESSONS[status]}`;
}

// The two papers that decide whether the car may legally be driven. Autocasco is
// optional cover and deliberately absent: `nearestValidity` answers which single
// date to print and is satisfied by any of the three.
const MANDATORY_PAPERS: readonly {
    field: 'inspectionValidUntil' | 'insuranceValidUntil';
    genitive: string;
}[] = [
    { field: 'inspectionValidUntil', genitive: 'przeglądu' },
    { field: 'insuranceValidUntil', genitive: 'ubezpieczenia OC' },
];

type VehicleNotice = {
    variant: VehicleStatusBadge['variant'];
    label: string;
    description: string;
};

// The one thing this car needs said, or null. Paperwork blocks nothing in the app
// itself, because `is_active` derives from status alone, so the copy names the fact
// and leaves the decision with the school rather than implying a block.
export function getVehicleNotice(
    vehicle: Vehicle,
    today: Date,
): VehicleNotice | null {
    // A car out of the pool answers the question by itself, and one card per view
    // carries the marker, so the paper check below only speaks for a car that is
    // otherwise available. The dates are still listed as rows either way.
    if (vehicle.status !== 'ACTIVE') {
        return {
            ...VEHICLE_STATUS[vehicle.status],
            description: `Pojazd nie pojawia się na liście do wyboru przy planowaniu jazd. ${PLANNED_LESSONS[vehicle.status]}`,
        };
    }

    const missing = MANDATORY_PAPERS.filter(
        (paper) => !vehicle[paper.field],
    ).map((paper) => paper.genitive);
    const expired = MANDATORY_PAPERS.filter((paper) =>
        isValidityExpired(vehicle[paper.field], today),
    ).map((paper) => paper.genitive);

    if (missing.length === 0 && expired.length === 0) return null;

    const sentences: string[] = [];
    if (expired.length > 0) {
        // "Termin" keeps the agreement fixed whichever paper it is: the papers
        // themselves are one masculine and one neuter noun, so naming them as
        // the subject would need a different verb for each.
        sentences.push(
            expired.length > 1
                ? `Terminy ${expired.join(' i ')} już minęły.`
                : `Termin ${expired[0]} już minął.`,
        );
    }
    if (missing.length > 0) {
        sentences.push(`Nikt nie wpisał daty ${missing.join(' ani ')}.`);
    }
    sentences.push(
        'Aplikacja nie blokuje przez to planowania jazd, o dopuszczeniu pojazdu do ruchu decyduje szkoła.',
    );

    return {
        variant: expired.length > 0 ? 'destructive' : 'warning',
        label:
            expired.length > 0
                ? 'Termin minął'
                : `Brak ${missing.length > 1 ? 'terminów' : 'terminu'}`,
        description: sentences.join(' '),
    };
}
