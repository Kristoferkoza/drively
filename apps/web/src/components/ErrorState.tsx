import { AlertTriangle } from 'lucide-react';

import { StateFrame, type StateFrameProps } from '@/components/StateFrame';

// A failed read is not an empty result: the data exists and we could not get
// it, so this says so and offers the way back instead of an empty list.
export const ErrorState = ({
    title = 'Nie udało się wczytać danych',
    description = 'Spróbuj ponownie za chwilę. Jeśli to się powtórzy, daj nam znać.',
    ...props
}: Omit<StateFrameProps, 'title'> & { title?: string }) => (
    <StateFrame
        data-slot="error-state"
        // Announced when it appears, the way a failure has to be, and the same
        // role `ErrorBox` carries for a failure inside a form.
        role="alert"
        icon={AlertTriangle}
        tone="text-danger-text bg-red-600/10"
        title={title}
        description={description}
        {...props}
    />
);
