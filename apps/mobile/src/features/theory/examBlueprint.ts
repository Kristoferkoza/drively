import type { ExamRules } from './offline/api';
import type { OfflineCatalog } from './offline/catalog';

// The exam the state sets (`apps/theory/constants.py`). These stand in until a
// session exists; offline the downloaded package carries its own rules. What an
// attempt is scored against arrives on the result and is never recomputed here.
export const WORD_EXAM = {
    questions: 32,
    minutes: 25,
    passScore: 68,
    maxScore: 74,
};

// Offline the rules come from the downloaded package: one drawn against a
// different blueprint would otherwise be described by numbers that are not its.
export function maxScoreFor(rules: ExamRules): number {
    return rules.blueprint.reduce(
        (total, entry) => total + entry.count * entry.points,
        0,
    );
}

export function examBlueprint(catalog: OfflineCatalog | null) {
    const rules = catalog?.exam;
    if (!rules) {
        return WORD_EXAM;
    }
    return {
        questions: rules.blueprint.reduce(
            (total, entry) => total + entry.count,
            0,
        ),
        minutes: Math.round(rules.totalSeconds / 60),
        passScore: rules.passScore,
        maxScore: maxScoreFor(rules),
    };
}
