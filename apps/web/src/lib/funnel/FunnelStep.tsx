'use client';

import type { FunnelEventType } from './track';
import { useFunnelStep } from './useFunnelStep';

interface FunnelStepProps {
    event: FunnelEventType;
    /** What makes this a distinct occurrence; usually the subject's uuid. */
    stepKey: string;
    schoolUuid?: string;
    category?: string;
}

/**
 * Records a funnel step from a server-rendered page (L26-FUNNEL-01).
 *
 * Renders nothing. It exists so a page does not have to become a client
 * component just to be measured: the measurement is the only part that needs
 * the browser, so the measurement is the only part that ships to it.
 */
export const FunnelStep = ({
    event,
    stepKey,
    schoolUuid,
    category,
}: FunnelStepProps) => {
    useFunnelStep(event, stepKey, { schoolUuid, category });
    return null;
};
