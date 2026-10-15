import { Clock3 } from 'lucide-react';

import { formatDate } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';

import { JOIN_REQUESTS_ANCHOR } from '../../szkoly/lib/constants';
import type { PendingJoinRequest } from '../../szkoly/lib/schemas';
import { HomeBlockCard } from './HomeBlockCard';

// The decision reaches the person as one notification; until then this is the
// only place that says the request was sent and is still waiting.
export const JoinRequestBlock = ({
    requests,
    marker = false,
}: {
    requests: PendingJoinRequest[];
    marker?: boolean;
}) => (
    <HomeBlockCard
        icon={Clock3}
        eyebrow="Prośba o dołączenie"
        title={
            requests.length === 1
                ? 'Szkoła jeszcze nie rozpatrzyła Twojej prośby'
                : 'Szkoły jeszcze nie rozpatrzyły Twoich próśb'
        }
        actionLabel={
            requests.length === 1 ? 'Sprawdź prośbę' : 'Sprawdź prośby'
        }
        actionHref={`${schoolRoutes.list.format()}#${JOIN_REQUESTS_ANCHOR}`}
        marker={marker}
    >
        <ul className="mt-5 space-y-2">
            {requests.map((request) => (
                <li key={request.uuid} className="text-sm wrap-break-word">
                    <span className="font-bold">{request.schoolName}</span>
                    {request.schoolCity && `, ${request.schoolCity}`}
                    <span className="text-muted-foreground">
                        {' '}
                        · wysłano {formatDate(request.requestDate)}
                    </span>
                </li>
            ))}
        </ul>
        <p className="text-muted-foreground mt-3 text-sm">
            Gdy szkoła odpowie, zobaczysz to tutaj.
        </p>
    </HomeBlockCard>
);
