'use client';

import { parseAsString, useQueryState } from 'nuqs';

import { NoticeBox } from '@/components/NoticeBox';
import { Button } from '@/components/ui/button';

import { formatDate } from '@/lib/formatters/date';

import type { NextFreeSlotLookup } from './student-calendar-schemas';

const TITLE = 'W tym tygodniu nie ma wolnych terminów';

// Moves the calendar the way its own arrows do, so the view and legend filters stay.
export const StudentNextFreeSlotNotice = ({
    lookup,
}: {
    lookup: NextFreeSlotLookup;
}) => {
    const [, setDateParam] = useQueryState(
        'dzien',
        parseAsString.withOptions({ shallow: false, history: 'push' }),
    );
    const { slot } = lookup;

    if (!slot) {
        return (
            <NoticeBox
                title={TITLE}
                description={`Nie ma ich też do ${formatDate(lookup.searchedUntil, { long: true })}. Poproś szkołę o wystawienie dodatkowych terminów jazd.`}
            />
        );
    }

    return (
        <NoticeBox
            title={TITLE}
            description={`Najbliższy jest ${formatDate(slot.date, { long: true })} o ${slot.startTime}.`}
        >
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void setDateParam(slot.date)}
            >
                Najbliższy wolny termin
            </Button>
        </NoticeBox>
    );
};
