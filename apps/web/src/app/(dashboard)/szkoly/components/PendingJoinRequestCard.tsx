import { Clock3 } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Heading } from '@/components/Heading';

import { formatDate } from '@/lib/formatters/date';

import type { PendingJoinRequest } from '../lib/schemas';

// Before this, the screen that submitted a join request reset to
// its empty pre-submission state, so a candidate had no way to tell "still
// waiting" apart from "never sent". This card is that missing state.
export const PendingJoinRequestCard = ({
    request,
}: {
    request: PendingJoinRequest;
}) => (
    <li
        className="border-border bg-card flex items-center gap-4 rounded-lg border border-dashed p-5"
        aria-label={`Prośba o dołączenie do ${request.schoolName} oczekuje na rozpatrzenie`}
    >
        <BgIcon size="xl" icon={Clock3} color="yellow" />

        <div className="space-y-1">
            <Heading level={3} size="md">
                {request.schoolName}
            </Heading>
            <p className="text-muted-foreground text-sm">
                {request.schoolCity}
            </p>
            <p className="text-sm font-bold">
                Prośba oczekuje na rozpatrzenie przez szkołę · wysłano{' '}
                {formatDate(request.requestDate)}
            </p>
        </div>
    </li>
);
