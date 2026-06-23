'use client';

import { CalendarPlus, Copy, Trash2 } from 'lucide-react';

import { DatePicker } from '@/components/date-picker';
import { TimeInput } from '@/components/inputs/TimeInput';
import { SingleSelect } from '@/components/select';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

import {
    getBookableSlotGenerationSlotLabel,
    type BookableSlotDraft,
    type BookableSlotDraftGroup,
} from '../../lib/bookable-slot-generation';
import { bookableSlotDurationOptions } from '../bookable-slot-duration';
import { formatBookableSlotCount } from './bookable-slot-generation-dialog-utils';

interface BookableSlotDraftAccordionProps {
    groups: BookableSlotDraftGroup[];
    invalidDraftSlotIds: Set<string>;
    draftGapWarningDates: Set<string>;
    onDraftSlotChange: (
        id: string,
        patch: Partial<Omit<BookableSlotDraft, 'id'>>,
    ) => void;
    onDraftSlotStartTimeChange: (slot: BookableSlotDraft, value: string) => void;
    onDraftSlotDurationChange: (slot: BookableSlotDraft, value: string) => void;
    onDuplicateDraftSlot: (slot: BookableSlotDraft) => void;
    onCopyDraftSlotToNextDay: (slot: BookableSlotDraft) => void;
    onRemoveDraftSlot: (id: string) => void;
}

export const BookableSlotDraftAccordion = ({
    groups,
    invalidDraftSlotIds,
    draftGapWarningDates,
    onDraftSlotChange,
    onDraftSlotStartTimeChange,
    onDraftSlotDurationChange,
    onDuplicateDraftSlot,
    onCopyDraftSlotToNextDay,
    onRemoveDraftSlot,
}: BookableSlotDraftAccordionProps) => (
    <Accordion
        type="multiple"
        defaultValue={groups.map((group) => group.date)}
        className="mt-4 grid gap-3"
    >
        {groups.map((group) => {
            const hasInvalidSlots = group.slots.some((slot) =>
                invalidDraftSlotIds.has(slot.id),
            );
            const hasGapWarning = draftGapWarningDates.has(group.date);

            return (
                <AccordionItem
                    key={group.date}
                    value={group.date}
                    className={cn(
                        'overflow-hidden rounded-2xl px-0',
                        hasInvalidSlots ? 'border-destructive/50' : '',
                        !hasInvalidSlots && hasGapWarning
                            ? 'border-yellow-200'
                            : '',
                    )}
                >
                    <AccordionTrigger className="bg-muted/40 px-4 py-3 hover:no-underline">
                        <div className="flex flex-1 flex-col gap-1 text-left sm:flex-row sm:items-center sm:justify-between">
                            <div className="grid gap-1">
                                <span>{group.date}</span>
                                <span className="text-muted-foreground text-xs font-normal">
                                    Kliknij, żeby zwinąć albo rozwinąć sloty
                                    tego dnia.
                                </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-sm font-normal">
                                <span className="text-muted-foreground">
                                    {formatBookableSlotCount(group.slots.length)}
                                </span>
                                {hasInvalidSlots ? (
                                    <span className="border-destructive/30 bg-destructive/5 text-destructive rounded-full border px-2 py-0.5 text-xs font-bold">
                                        błąd
                                    </span>
                                ) : null}
                                {!hasInvalidSlots && hasGapWarning ? (
                                    <span className="rounded-full border border-yellow-200 bg-yellow-50 px-2 py-0.5 text-xs font-bold text-yellow-900">
                                        luka
                                    </span>
                                ) : null}
                            </div>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className="grid gap-3 p-3">
                        {group.slots.map((slot) => (
                            <BookableSlotDraftRow
                                key={slot.id}
                                slot={slot}
                                isInvalid={invalidDraftSlotIds.has(slot.id)}
                                onDraftSlotChange={onDraftSlotChange}
                                onDraftSlotStartTimeChange={
                                    onDraftSlotStartTimeChange
                                }
                                onDraftSlotDurationChange={
                                    onDraftSlotDurationChange
                                }
                                onDuplicateDraftSlot={onDuplicateDraftSlot}
                                onCopyDraftSlotToNextDay={
                                    onCopyDraftSlotToNextDay
                                }
                                onRemoveDraftSlot={onRemoveDraftSlot}
                            />
                        ))}
                    </AccordionContent>
                </AccordionItem>
            );
        })}
    </Accordion>
);

interface BookableSlotDraftRowProps {
    slot: BookableSlotDraft;
    isInvalid: boolean;
    onDraftSlotChange: (
        id: string,
        patch: Partial<Omit<BookableSlotDraft, 'id'>>,
    ) => void;
    onDraftSlotStartTimeChange: (slot: BookableSlotDraft, value: string) => void;
    onDraftSlotDurationChange: (slot: BookableSlotDraft, value: string) => void;
    onDuplicateDraftSlot: (slot: BookableSlotDraft) => void;
    onCopyDraftSlotToNextDay: (slot: BookableSlotDraft) => void;
    onRemoveDraftSlot: (id: string) => void;
}

const BookableSlotDraftRow = ({
    slot,
    isInvalid,
    onDraftSlotChange,
    onDraftSlotStartTimeChange,
    onDraftSlotDurationChange,
    onDuplicateDraftSlot,
    onCopyDraftSlotToNextDay,
    onRemoveDraftSlot,
}: BookableSlotDraftRowProps) => (
    <div
        className={cn(
            'grid gap-3 rounded-2xl border p-3 md:grid-cols-[1.1fr_1fr_1fr_1fr_minmax(0,1.2fr)] md:items-end',
            isInvalid
                ? 'border-destructive/50 bg-destructive/5'
                : 'bg-background',
        )}
    >
        <div className="grid gap-2">
            <Label htmlFor={`slot-date-${slot.id}`}>Dzień</Label>
            <DatePicker
                id={`slot-date-${slot.id}`}
                value={slot.date}
                onValueChange={(date) => onDraftSlotChange(slot.id, { date })}
                triggerClassName="w-full"
            />
        </div>

        <div className="grid gap-2">
            <Label htmlFor={`slot-start-${slot.id}`}>Od</Label>
            <TimeInput
                id={`slot-start-${slot.id}`}
                value={slot.startTime}
                onChange={(event) =>
                    onDraftSlotStartTimeChange(slot, event.target.value)
                }
            />
        </div>

        <div className="grid gap-2">
            <Label htmlFor={`slot-end-${slot.id}`}>Do</Label>
            <TimeInput
                id={`slot-end-${slot.id}`}
                value={slot.endTime}
                onChange={(event) =>
                    onDraftSlotChange(slot.id, { endTime: event.target.value })
                }
            />
        </div>

        <SingleSelect
            label="Długość"
            value={slot.durationMinutes}
            onValueChange={(value: string) =>
                onDraftSlotDurationChange(slot, value)
            }
            options={bookableSlotDurationOptions}
            showClearOption={false}
        />

        <div className="flex flex-wrap gap-2 md:justify-end">
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onDuplicateDraftSlot(slot)}
                aria-label={`Duplikuj slot ${getBookableSlotGenerationSlotLabel(
                    slot,
                )}`}
            >
                <Copy className="size-4" aria-hidden="true" />
                Duplikuj
            </Button>
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onCopyDraftSlotToNextDay(slot)}
                aria-label={`Skopiuj slot ${getBookableSlotGenerationSlotLabel(
                    slot,
                )} na kolejny dzień`}
            >
                <CalendarPlus className="size-4" aria-hidden="true" />
                +1 dzień
            </Button>
            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onRemoveDraftSlot(slot.id)}
                aria-label={`Usuń slot ${getBookableSlotGenerationSlotLabel(slot)}`}
            >
                <Trash2 className="size-4" aria-hidden="true" />
                Usuń
            </Button>
        </div>
    </div>
);
