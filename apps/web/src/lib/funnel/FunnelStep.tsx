'use client';

import type { FunnelEventType } from './track';
import { useFunnelStep } from './use-funnel-step';

interface FunnelStepProps {
    event: FunnelEventType;
    /** What makes this a distinct occurrence; usually the subject's uuid. */
    stepKey: string;
    schoolUuid?: string;
    category?: string;
}

/** Renders nothing: only the measurement needs the browser, so only it ships there. */
export const FunnelStep = ({
    event,
    stepKey,
    schoolUuid,
    category,
}: FunnelStepProps) => {
    useFunnelStep(event, stepKey, { schoolUuid, category });
    return null;
};
