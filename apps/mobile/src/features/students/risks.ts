type RiskTone = 'destructive' | 'warning' | 'pending';

/**
 * How loudly a risk reads.
 *
 * The backend ranks and words them; the client only picks a colour. Re-scoring
 * here would be a second opinion about what is urgent, and the two would drift
 * the first time the school's rules changed.
 */
export function getRiskTone(severity: string): RiskTone {
    const normalized = severity.toUpperCase();
    if (normalized === 'HIGH' || normalized === 'CRITICAL')
        return 'destructive';
    if (normalized === 'MEDIUM') return 'warning';
    return 'pending';
}

/**
 * A progress part as "12 z 30 h", or null when the course does not require it.
 *
 * A part with `required: 0` is not zero progress - it is a part this course
 * does not have. Rendering it as an empty bar would tell staff the learner is
 * behind on something nobody asked them to do.
 */
export function formatProgressPart(
    part: { done: number; required: number } | null | undefined,
): string | null {
    if (!part || part.required <= 0) return null;
    return `${part.done} z ${part.required} h`;
}

/** Ratio for the bar, clamped so an over-delivered course does not overflow it. */
export function progressRatio(part: {
    done: number;
    required: number;
}): number {
    if (part.required <= 0) return 0;
    return Math.min(part.done / part.required, 1);
}
