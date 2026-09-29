import type { ReactNode } from 'react';

import { Lock } from 'lucide-react';

import { StateFrame, type StateFrameProps } from '@/components/StateFrame';

// A missing permission is not an empty state: the section exists and the role
// does not cover it, so this says so and points at asking for access.
export const ForbiddenState = (
    props: StateFrameProps & {
        /** Why, and whom to ask. In the school panel it comes from `area-denial.ts`. */
        description: ReactNode;
    },
) => (
    <StateFrame
        data-slot="forbidden-state"
        icon={Lock}
        tone="text-warning-text bg-yellow-500/12"
        {...props}
    />
);
