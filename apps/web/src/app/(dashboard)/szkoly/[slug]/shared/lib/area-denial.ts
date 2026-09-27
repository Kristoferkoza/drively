import {
    getPermissionLabel,
    type CapabilityName,
    type PermissionKey,
} from '@/lib/work-permissions';

import { AREA_DENIAL_ENTRIES, type AreaDenial } from './area-denial-entries';

/** Exported for the test that pins the "several keys" join grammar (no live entry has 3+ keys any more). */
export const formatAskSentence = (keys: PermissionKey[]) => {
    const labels = keys.map((key) => `„${getPermissionLabel(key)}”`);
    if (labels.length === 1)
        return `Poproś właściciela o uprawnienie ${labels[0]}.`;
    const last = labels[labels.length - 1];
    const rest = labels.slice(0, -1).join(', ');
    return `Poproś właściciela o jedno z uprawnień: ${rest} lub ${last}.`;
};

const DENIALS = new Map<string, AreaDenial>(AREA_DENIAL_ENTRIES);

const FALLBACK: AreaDenial = {
    title: 'Ta sekcja jest poza Twoim zakresem',
    reason: 'Twoja rola nie obejmuje tego obszaru panelu.',
    ask: [],
};

// Three reasons a place needs its own name instead of a capability: its door is
// wider than any single one, it is one tab of an area whose capability would
// name the whole area, or the rule is a local predicate over the policy or the
// data scope rather than a capability at all. Spelled out so a typo is a type
// error.
type SectionName =
    | 'section:analytics'
    | 'section:document-export'
    | 'section:finances'
    | 'section:instructor-payouts'
    | 'section:lesson-calendar'
    | 'section:lesson-documentation-amendments'
    | 'section:lesson-documentation-history'
    | 'section:operations'
    | 'section:operations-inbox'
    | 'section:receivables'
    | 'section:school-calendar'
    | 'tab:finances:instructors'
    | 'tab:finances:orders'
    | 'tab:finances:payments'
    | 'tab:finances:settlements'
    | 'tab:operations:queue'
    | 'tab:operations:proposals'
    | 'tab:operations:first-lesson'
    | 'tab:operations:lesson-settlements'
    | 'tab:operations:tasks'
    | 'tab:operations:inquiries'
    | 'tab:operations:authority-reports'
    | 'tab:operations:register'
    | 'tab:operations:school-wide'
    | 'scope:finances:managerial-report'
    | 'scope:finances:payouts'
    | 'scope:finances:payouts-summary'
    | 'school:no-membership';

export type DeniedRequirement = CapabilityName | PermissionKey | SectionName;

export const describeAreaDenial = (
    requirement: DeniedRequirement,
): { title: string; description: string } => {
    const denial = DENIALS.get(requirement) ?? FALLBACK;
    const sentence = denial.ask.length
        ? ` ${formatAskSentence(denial.ask)}`
        : '';
    return { title: denial.title, description: `${denial.reason}${sentence}` };
};

/** Exported for the test that keeps this map covering every gate in the panel. */
export const describedRequirements = (): string[] => [...DENIALS.keys()];
