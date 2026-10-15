import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import {
    theoryQuestionScopeLabels,
    type TheoryQuestionScope,
} from '../lib/question-format';

interface TheoryQuestionBadgesProps {
    progressLabel: string;
    scope: TheoryQuestionScope;
    points: number;
    children?: ReactNode;
}

export const TheoryQuestionBadges = ({
    progressLabel,
    scope,
    points,
    children,
}: TheoryQuestionBadgesProps) => (
    <>
        <Badge showIcon={false}>{progressLabel}</Badge>
        <Badge showIcon={false}>
            {safeGet(theoryQuestionScopeLabels, scope)}
        </Badge>
        <Badge showIcon={false}>{points} pkt</Badge>
        {children}
    </>
);
