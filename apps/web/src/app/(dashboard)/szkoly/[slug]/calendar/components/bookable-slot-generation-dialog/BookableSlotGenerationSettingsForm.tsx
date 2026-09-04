'use client';

import type { DateRangeValue } from '@/components/date-picker';
import { DatePicker } from '@/components/date-picker';
import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { bookableSlotDurationOptions } from '../bookable-slot-duration';

interface BookableSlotGenerationSettingsFormProps {
    schoolSlug: string;
    selectedInstructorUuid?: string;
    dateFrom: string;
    dateTo: string;
    preferredDurationMinutes: string;
    replaceExistingFreeSlots: boolean;
    previewPending: boolean;
    previewAction: (payload: FormData) => void;
    onDateRangeChange: (value: DateRangeValue) => void;
    onPreferredDurationChange: (value: string) => void;
    onReplaceExistingFreeSlotsChange: (value: boolean) => void;
    onPreviewSubmit: () => void;
}

export const BookableSlotGenerationSettingsForm = ({
    schoolSlug,
    selectedInstructorUuid,
    dateFrom,
    dateTo,
    preferredDurationMinutes,
    replaceExistingFreeSlots,
    previewPending,
    previewAction,
    onDateRangeChange,
    onPreferredDurationChange,
    onReplaceExistingFreeSlotsChange,
    onPreviewSubmit,
}: BookableSlotGenerationSettingsFormProps) => (
    <form
        method="post"
        action={previewAction}
        className="grid gap-4"
        onSubmit={onPreviewSubmit}
    >
        <input type="hidden" name="schoolSlug" value={schoolSlug} />
        <input
            type="hidden"
            name="instructorUuid"
            value={selectedInstructorUuid}
        />
        <input
            type="hidden"
            name="preferredDurationMinutes"
            value={preferredDurationMinutes}
        />
        <input
            type="hidden"
            name="replaceExistingFreeSlots"
            value={String(replaceExistingFreeSlots)}
        />

        <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-end">
            <div className="grid gap-2">
                <Label htmlFor="bookable-slot-generation-date-range">
                    Zakres dat
                </Label>
                <DatePicker
                    id="bookable-slot-generation-date-range"
                    mode="range"
                    value={{ from: dateFrom, to: dateTo }}
                    onValueChange={onDateRangeChange}
                    names={{ from: 'dateFrom', to: 'dateTo' }}
                    triggerClassName="w-full"
                    required
                />
            </div>

            <SingleSelect
                label="Najczęstsza długość zajęć"
                value={preferredDurationMinutes}
                onValueChange={onPreferredDurationChange}
                options={bookableSlotDurationOptions}
                showClearOption={false}
            />

            <Button type="submit" disabled={previewPending}>
                {previewPending ? 'Generuję...' : 'Wygeneruj podgląd'}
            </Button>
        </div>

        <div className="flex items-start gap-3 rounded-lg border px-4 py-3 text-sm">
            <Checkbox
                id="bookable-slot-generation-replace"
                checked={replaceExistingFreeSlots}
                onCheckedChange={(checked) =>
                    onReplaceExistingFreeSlotsChange(checked === true)
                }
            />
            <Label
                htmlFor="bookable-slot-generation-replace"
                className="grid gap-1 font-normal max-sm:min-h-11"
            >
                <span className="font-bold">
                    Zastąp wolne istniejące sloty w tym zakresie
                </span>
                <span className="text-muted-foreground">
                    Wolne sloty zostaną usunięte przy zapisie, żeby nie
                    zostawiać szumu w kalendarzu. Zajęte sloty nie zostaną
                    ruszone.
                </span>
            </Label>
        </div>
    </form>
);
