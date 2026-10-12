'use client';

import { parseAsString, useQueryStates } from 'nuqs';

import { DatePicker } from '@/components/date-picker';
import { Button } from '@/components/ui/button';

import { safeGet } from '@/utils/safe-get';

import {
    getSettlementPeriod,
    matchSettlementPreset,
    type SettlementPeriodPreset,
} from '../../lib/settlement-period';

const PRESET_LABELS: Record<SettlementPeriodPreset, string> = {
    current: 'Bieżący miesiąc',
    previous: 'Poprzedni miesiąc',
};

// The period lives in the address, so a payout list can be linked and reloaded as it was.
export const SettlementPeriodPicker = () => {
    const [period, setPeriod] = useQueryStates(
        {
            od: parseAsString.withDefault(''),
            do: parseAsString.withDefault(''),
        },
        { shallow: false },
    );
    const today = new Date();
    const activePreset = matchSettlementPreset(period, today);

    return (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div
                role="group"
                aria-label="Okres rozliczenia"
                className="flex flex-wrap gap-2"
            >
                {(['current', 'previous'] as const).map((preset) => (
                    <Button
                        key={preset}
                        type="button"
                        size="sm"
                        variant={
                            activePreset === preset ? 'default' : 'outline'
                        }
                        aria-pressed={activePreset === preset}
                        onClick={() =>
                            void setPeriod(getSettlementPeriod(preset, today))
                        }
                    >
                        {safeGet(PRESET_LABELS, preset)}
                    </Button>
                ))}
            </div>
            <DatePicker
                id="settlement-period"
                mode="range"
                value={{ from: period.od, to: period.do }}
                onValueChange={(value) =>
                    void setPeriod({ od: value.from ?? '', do: value.to ?? '' })
                }
                placeholder="Zakres dat"
                aria-label="Zakres dat rozliczenia"
                disableFutureDates
            />
        </div>
    );
};
