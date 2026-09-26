import type { ComponentProps } from 'react';

import { ForbiddenState } from '@/components/ForbiddenState';

import { describeAreaDenial, type DeniedRequirement } from '../lib/area-denial';

// A refusal inside a page or a card. The wording is not a prop: `denied` names
// the requirement and `area-denial.ts` owns the sentence.
export const AreaDenialState = ({
    denied,
    ...props
}: { denied: DeniedRequirement } & Omit<
    ComponentProps<typeof ForbiddenState>,
    'title' | 'description'
>) => <ForbiddenState {...describeAreaDenial(denied)} {...props} />;
