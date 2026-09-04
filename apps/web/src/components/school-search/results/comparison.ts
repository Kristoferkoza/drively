import type { Course, DrivingSchool } from '@/components/school-search/schemas';

import { formatMoney } from '@/lib/formatters/money';
import { formatPercent, formatRating } from '@/lib/formatters/number';

/**
 * Building a comparison of offers within a city (L26-DISC-03).
 *
 * The rule the spec insists on: **do not line up empty or unverified fields as
 * if they were equivalent**. A missing answer is not "nie", a price with no
 * stated source is not the same claim as a verified one, and a percentage
 * without its sample size invites the wrong conclusion. Every one of those
 * becomes an explicit gap here, never a dash the reader will mistake for data.
 */

type CellBody =
    | { kind: 'value'; text: string }
    /** No data, and the reason, so the reader knows it is a gap and not a zero. */
    | { kind: 'missing'; text: string };

/** A cell knows which school it belongs to, so rendering never indexes by position. */
type ComparisonCell = CellBody & { schoolUuid: string };

export type ComparisonRow = {
    key: string;
    label: string;
    cells: ComparisonCell[];
};

export type ComparedSchool = {
    school: DrivingSchool;
    course: Course | null;
};

const value = (text: string): CellBody => ({ kind: 'value', text });
const missing = (text: string): CellBody => ({ kind: 'missing', text });

function priceCell(course: Course | null): CellBody {
    if (!course) return missing('Brak oferty w tej kategorii');
    if (!course.priceSource) return missing('Cena bez podanego źródła');
    return value(formatMoney(course.basePrice));
}

function hoursCell(hours: number | undefined): CellBody {
    return typeof hours === 'number'
        ? value(`${hours} godz.`)
        : missing('Nie podano');
}

function instalmentsCell(course: Course | null): CellBody {
    if (!course || course.installmentsAvailable === undefined) {
        return missing('Nie podano');
    }
    return value(course.installmentsAvailable ? 'Tak' : 'Nie');
}

function scopeCell(course: Course | null): CellBody {
    // An unanswered item has no row at all, so an empty list means the school
    // described nothing, not that everything is excluded.
    if (!course || course.scope.length === 0) {
        return missing('Szkoła nie opisała, co obejmuje cena');
    }
    const included = course.scope.filter((item) => item.isIncluded).length;
    return value(`${included} z ${course.scope.length} pozycji w cenie`);
}

function passRateCell(school: DrivingSchool): CellBody {
    // The threshold lives on the backend now, which sends null for both fields
    // below it (L26-SEC-12). Hiding the number here while the API published it
    // was never protection, and the count of attempts identifies a person as
    // surely as the percentage does, so neither reaches this component any more.
    if (school.passRate === null || school.passRateSampleSize === null) {
        return missing('Za mało wyników egzaminów');
    }
    return value(
        `${formatPercent(school.passRate)} z ${school.passRateSampleSize} podejść`,
    );
}

function ratingCell(school: DrivingSchool): CellBody {
    if (school.reviewCount === 0) return missing('Brak opinii');
    return value(`${formatRating(school.rating)} (${school.reviewCount})`);
}

function distanceCell(school: DrivingSchool): CellBody {
    // One field among many, not a filter on the set: the learner compares the
    // schools they picked, wherever they are in the city.
    return school.distanceKm === null
        ? missing('Bez punktu odniesienia')
        : value(`${school.distanceKm} km`);
}

function availabilityCell(school: DrivingSchool): CellBody {
    const nearest = school.nearestAvailability;
    return nearest
        ? value(`${nearest.date}, ${nearest.startsAt}`)
        : missing('Szkoła nie publikuje terminów');
}

function verificationCell(course: Course | null): CellBody {
    if (!course) return missing('Brak oferty w tej kategorii');
    return course.isComparable
        ? value('Zweryfikowana i opisana')
        : missing('Oferta nieporównywalna');
}

export function buildComparison(entries: ComparedSchool[]): ComparisonRow[] {
    const row = (
        key: string,
        label: string,
        cell: (entry: ComparedSchool) => CellBody,
    ): ComparisonRow => ({
        key,
        label,
        cells: entries.map((entry) => ({
            ...cell(entry),
            schoolUuid: entry.school.uuid,
        })),
    });

    return [
        row('price', 'Cena', ({ course }) => priceCell(course)),
        row('theory', 'Godziny teorii', ({ course }) =>
            hoursCell(course?.theoryHours),
        ),
        row('practice', 'Godziny praktyki', ({ course }) =>
            hoursCell(course?.practiceHours),
        ),
        row('instalments', 'Raty', ({ course }) => instalmentsCell(course)),
        row('scope', 'Co obejmuje cena', ({ course }) => scopeCell(course)),
        row('passRate', 'Zdawalność', ({ school }) => passRateCell(school)),
        row('rating', 'Ocena', ({ school }) => ratingCell(school)),
        row('availability', 'Najbliższy termin', ({ school }) =>
            availabilityCell(school),
        ),
        row('distance', 'Odległość', ({ school }) => distanceCell(school)),
        row('verification', 'Weryfikacja', ({ course }) =>
            verificationCell(course),
        ),
    ];
}

/**
 * Whether lining these up says anything.
 *
 * One offer is not a comparison, and neither is a set where nothing is
 * comparable: showing ten "brak danych" rows side by side suggests the schools
 * are alike, when the truth is that we know nothing about either.
 */
export function comparisonIsInformative(entries: ComparedSchool[]): boolean {
    if (entries.length < 2) return false;
    return entries.some((entry) => entry.course?.isComparable === true);
}
