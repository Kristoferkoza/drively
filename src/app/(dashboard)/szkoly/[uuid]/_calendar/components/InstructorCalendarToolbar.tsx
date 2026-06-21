'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { CalendarDays } from 'lucide-react';

import { SingleSelect } from '@/components/select';

import type { SchoolCalendarInstructor } from '../../lib/calendar-schemas';

interface InstructorCalendarToolbarProps {
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
}

export const InstructorCalendarToolbar = ({
    selectedInstructorUuid,
    instructors,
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
        <div className="bg-card flex flex-col gap-3 rounded-2xl p-4 shadow-sm lg:flex-row lg:items-end lg:justify-between">
            <SingleSelect
                label="Instruktor"
                value={defaultInstructorUuid}
                onValueChange={(value: string) => setInstructorParam(value)}
                options={instructorOptions}
                showClearOption={false}
                containerClassName="min-w-0 sm:max-w-80 sm:flex-1"
                triggerClassName="min-w-0 overflow-hidden"
            />

            <p className="text-muted-foreground flex items-center gap-2 text-sm lg:text-right">
                <CalendarDays className="size-4" aria-hidden="true" />
                Datę i tydzień zmienisz bezpośrednio nad kalendarzem.
            </p>
        </div>
    );
};
