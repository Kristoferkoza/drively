import { formatDate, toISODate } from '@/lib/date';

// String compare of 'YYYY-MM-DD' is timezone-safe: parsing to `Date` first is
// how a car goes out of service a day early for somebody in another zone. Its
// own module, because the fleet list, the vehicle detail and the staff profile
// all ask the same question.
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

// The first paper that has already expired, else the one expiring soonest. A
// fleet row that printed every date spent three lines on facts only read when
// something is wrong with them; the list answers whether the car can be driven.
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

// Two things the sentence has to get right. A required paper with no date at
// all outranks any date, because `nearestValidity` drops an undated paper
// before it starts comparing, so a car with no inspection recorded read like a
// car in order. And the three papers are nouns of two genders, so `status.ts`
// makes the term the subject and leaves the paper in the genitive.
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
