import { formatDate, isValidityExpired } from '@/lib/date';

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
    const expired = dated
        .filter((paper) => isValidityExpired(paper.iso, today))
        .sort((a, b) => a.iso.localeCompare(b.iso));
    const [firstExpired] = expired;
    if (firstExpired) return { ...firstExpired, expired: true };

    const [soonest] = [...dated].sort((a, b) => a.iso.localeCompare(b.iso));
    return soonest ? { ...soonest, expired: false } : null;
}

// A required paper with no date at all outranks any date, because `nearestValidity`
// drops an undated paper before comparing, so a car with no inspection read as in
// order. The papers are nouns of two genders, so the term becomes the subject.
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
