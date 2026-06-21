'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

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
        <div className="max-w-sm">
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
    );
};
