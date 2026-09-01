import { type Vehicle } from './api';
import { isValidityExpired } from './validity';

/**
 * The vehicle status vocabulary, stated once.
 *
 * L26-DS-07 is "one status, one label, one glyph on both platforms", and web
 * states it in apps/web/src/lib/status/vehicles.ts. Mobile used to keep its copy
 * inside VehicleRow, where nothing could import it, so the next screen that
 * needed a label copied the map instead of reusing it.
 */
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

// What a non-active status means for the car as it already stands.
// VehicleEditForm says the same two consequences in the future tense, because
// there they describe an edit that has not been saved yet. The clause the two
// files share is deliberately the same sentence, word for word, so that
// correcting one is visibly correcting the other.
const OFF_ROAD: Record<Exclude<Vehicle['status'], 'ACTIVE'>, string> = {
    SERVICE:
        'Pojazd nie pojawia się na liście do wyboru przy planowaniu jazd. Jazdy już na nim zaplanowane zostają.',
    RETIRED:
        'Pojazd nie pojawia się na liście do wyboru przy planowaniu jazd. Jazdom już na nim zaplanowanym trzeba ręcznie przypisać inny pojazd.',
};

// The two papers that decide whether the car may legally be driven. Autocasco
// is optional cover and is deliberately absent: `nearestValidity` answers a
// different question (which single date to print on a list row) and is
// satisfied by any one of the three, so a car with no inspection, no OC and an
// autocasco date came out of it looking fine.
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

/**
 * The one thing this car needs said before anything else, or null when there is
 * nothing: a card reporting that everything is in order would appear on every
 * vehicle that is in order, which is most of a working fleet.
 *
 * Paperwork blocks nothing in the app itself (SchoolVehicle.save derives
 * is_active from status alone, apps/backend/apps/schools/models/vehicles.py),
 * so the copy names the fact and leaves the decision with the school rather
 * than implying a block that does not exist.
 */
export function getVehicleNotice(
    vehicle: Vehicle,
    today: Date,
): VehicleNotice | null {
    // A car that is out of the pool answers the question by itself, and one
    // card per view carries the marker (DESIGN.md section 5), so the paper
    // check below only speaks for a car that is otherwise available. The dates
    // are still listed as rows either way.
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
