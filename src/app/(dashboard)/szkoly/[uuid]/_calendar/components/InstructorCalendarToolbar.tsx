'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { SingleSelect } from '@/components/select';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/calendar-schemas';
import { BookableSlotGenerationDialog } from './BookableSlotGenerationDialog';

interface InstructorCalendarToolbarProps {
    schoolUuid: string;
    selectedInstructorUuid?: string;
    selectedDateFrom: string;
    selectedDateTo: string;
    instructors: SchoolCalendarInstructor[];
    calendarEvents: SchoolCalendarEvent[];
    canManageBookableSlots: boolean;
}

export const InstructorCalendarToolbar = ({
    schoolUuid,
    selectedInstructorUuid,
    selectedDateFrom,
    selectedDateTo,
    instructors,
    calendarEvents,
    canManageBookableSlots,
}: InstructorCalendarToolbarProps) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const setInstructorParam = (instructorUuid: string) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('instruktor', instructorUuid);
        router.push(`${pathname}?${params.toString()}`);
    };

    const defaultInstructorUuid =
        selectedInstructorUuid ??
        instructors.find((instructor) => instructor.isCurrentUser)?.uuid ??
        instructors[0]?.uuid ??
        '';
    const instructorOptions = instructors.map((instructor) => ({
        value: instructor.uuid,
        label: instructor.isCurrentUser
            ? `${instructor.name} · mój grafik`
            : instructor.name,
    }));

    return (
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="w-full max-w-sm">
                <SingleSelect
                    label="Instruktor"
                    value={defaultInstructorUuid}
                    onValueChange={(value: string) => setInstructorParam(value)}
                    options={instructorOptions}
                    showClearOption={false}
                    containerClassName="min-w-0"
                    triggerClassName="min-w-0 overflow-hidden"
                />
            </div>

            {canManageBookableSlots ? (
                <BookableSlotGenerationDialog
                    schoolUuid={schoolUuid}
                    selectedInstructorUuid={defaultInstructorUuid}
                    selectedDateFrom={selectedDateFrom}
                    selectedDateTo={selectedDateTo}
                    instructors={instructors}
                    calendarEvents={calendarEvents}
                />
            ) : null}
        </div>
    );
};
