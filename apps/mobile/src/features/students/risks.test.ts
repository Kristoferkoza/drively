import { formatProgressPart, getRiskTone, progressRatio } from './risks';

describe('getRiskTone', () => {
    it('separates urgent from merely worth knowing', () => {
        expect(getRiskTone('HIGH')).toBe('destructive');
        expect(getRiskTone('CRITICAL')).toBe('destructive');
        expect(getRiskTone('MEDIUM')).toBe('warning');
        expect(getRiskTone('LOW')).toBe('pending');
    });

    it('reads a severity it has never seen as the quiet one', () => {
        // Shouting about something the client does not understand is worse
        // than showing it plainly - the backend ranks these, not us.
        expect(getRiskTone('BRAND_NEW')).toBe('pending');
    });
});

describe('formatProgressPart', () => {
    it('leaves out a part the course does not require', () => {
        // required: 0 is not zero progress, it is a part nobody asked for. An
        // empty bar would tell staff the learner is behind on it.
        expect(formatProgressPart({ done: 0, required: 0 })).toBeNull();
        expect(formatProgressPart(null)).toBeNull();
        expect(formatProgressPart(undefined)).toBeNull();
    });

    it('states both halves of a required part', () => {
        expect(formatProgressPart({ done: 12, required: 30 })).toBe(
            '12 z 30 h',
        );
    });
});

describe('progressRatio', () => {
    it('clamps an over-delivered course so the bar does not overflow', () => {
        expect(progressRatio({ done: 35, required: 30 })).toBe(1);
    });

    it('does not divide by a requirement of zero', () => {
        expect(progressRatio({ done: 5, required: 0 })).toBe(0);
    });
});
