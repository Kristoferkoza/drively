import { formatDate, toISODate } from '@/lib/date';

/**
 * True when a validity date (inspection, insurance) is strictly before today.
 *
 * String compare of 'YYYY-MM-DD' is timezone-safe: parsing to `Date` first is
 * how a car goes out of service a day early for somebody in another zone.
 *
 * Lives in its own module rather than beside a component, because the fleet
 * list, the vehicle detail and the staff profile all ask the same question.
 */
export function isValidityExpired(iso: string | null, today: Date): boolean {
    if (!iso) return false;
    return iso.slice(0, 10) < toISODate(today);
}

export type ValidityPaper = {
    label: string;
    /** For the sentences that need the paper as an object, not a subject. */
    genitive: string;
    iso: string | null;
    /** A car may lawfully carry no autocasco; it may not lack the other two. */
    required: boolean;
};

/**
 * The one paper worth naming on a list row: the first that has already
 * expired, else the one that expires soonest.
 *
 * A fleet row that printed every date spent three lines on facts that are only
 * read when something is wrong with them. The detail screen still lists them
 * all; the list answers "can this car be driven", which is a single date.
 */
export function nearestValidity(
    papers: ValidityPaper[],
    today: Date,
): { label: string; genitive: string; iso: string; expired: boolean } | null {
    const dated = papers.filter(
        (paper): paper is ValidityPaper & { iso: string } => Boolean(paper.iso),
    );
    if (dated.length === 0) return null;

    const expired = dated
        .filter((paper) => isValidityExpired(paper.iso, today))
        .sort((a, b) => a.iso.localeCompare(b.iso));
    if (expired.length > 0) {
        return { ...expired[0], expired: true };
    }

    const soonest = [...dated].sort((a, b) => a.iso.localeCompare(b.iso))[0];
    return { ...soonest, expired: false };
}

/**
 * The paperwork line under a fleet row, in Polish that agrees with itself.
 *
 * Two things the sentence has to get right and the row could not.
 *
 * A required paper with no date at all outranks any date. `nearestValidity`
 * drops an undated paper before it starts comparing, so a car with no
 * inspection recorded and insurance valid into next year came out of it
 * reading "OC do 30.06.2027", which is the line a car in order gets.
 *
 * And the papers are nouns of two genders: `przegląd` is masculine, `OC` and
 * `autocasco` are neuter, so "OC wygasł" does not agree. `status.ts` already
 * settled this by making `Termin` the subject and leaving the paper in the
 * genitive, which keeps one verb form correct for all three.
 */
export function describeValidity(
    papers: ValidityPaper[],
    today: Date,
): { text: string; alarming: boolean } | null {
    const missing = papers.filter((paper) => paper.required && !paper.iso);
    if (missing.length > 0) {
        return {
            text: `Brak daty ${missing.map((paper) => paper.genitive).join(' i ')}`,
            alarming: true,
        };
    }

    const nearest = nearestValidity(papers, today);
    if (!nearest) return null;

    return {
        text: nearest.expired
            ? `Termin ${nearest.genitive} minął ${formatDate(nearest.iso)}`
            : `${nearest.label} do ${formatDate(nearest.iso)}`,
        alarming: nearest.expired,
    };
}
