import { Loader2 } from 'lucide-react';

import { StateFrame, type StateFrameProps } from '@/components/StateFrame';

// The fourth state, in the same grammar as the other three, for a wait long
// enough that an empty frame would read as "nothing here".
export const LoadingState = ({
    title = 'Wczytuję dane',
    ...props
}: Omit<StateFrameProps, 'title' | 'action'> & { title?: string }) => (
    <StateFrame
        data-slot="loading-state"
        aria-busy="true"
        aria-live="polite"
        icon={Loader2}
        iconClassName="animate-spin motion-reduce:animate-none"
        title={title}
        {...props}
    />
);
