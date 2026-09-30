import { isValidityExpired } from '@/lib/date';

import { type Vehicle } from './api';

// One status, one label, one glyph on both platforms. Mobile used to keep its copy
// inside `VehicleRow` where nothing could import it, so the next screen that needed
// a label copied the map instead of reusing it.
type VehicleStatusBadge = {
    label: string;
    variant: 'success' | 'warning' | 'destructive';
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

// What a non-active status means for the car as it already stands. The edit form
// says the same two consequences in the future tense, and the shared clause is
// deliberately word for word, so correcting one is visibly correcting the other.
const OFF_ROAD: Record<Exclude<Vehicle['status'], 'ACTIVE'>, string> = {
    SERVICE:
        'Pojazd nie pojawia się na liście do wyboru przy planowaniu jazd. Jazdy już na nim zaplanowane zostają.',
    RETIRED:
        'Pojazd nie pojawia się na liście do wyboru przy planowaniu jazd. Jazdom już na nim zaplanowanym trzeba ręcznie przypisać inny pojazd.',
};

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
            description: OFF_ROAD[vehicle.status],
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
