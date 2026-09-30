import { formatDate, isValidityExpired } from '@/lib/date';

import { Row } from './ui';

// The hint carries the state as well as the colour, because colour is never the
// only signal; the caller words it, since the papers are nouns of different genders.
export function ValidityRow({
    label,
    iso,
    today,
    expiredHint,
    last = false,
}: {
    label: string;
    iso: string | null;
    today: Date;
    expiredHint: string;
    last?: boolean;
}) {
    const expired = isValidityExpired(iso, today);
    return (
        <Row
            label={label}
            value={iso ? formatDate(iso) : 'brak'}
            hint={expired ? expiredHint : undefined}
            danger={expired}
            last={last}
        />
    );
}
