'use client';

import { Clock3 } from 'lucide-react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { SchoolCalendarInstructor } from '../../lib/calendar-schemas';
import {
    BookableSlotsForm,
    getBookableSlotSummary,
} from './BookableSlotsForm';

interface BookableSlotsManagerProps {
    schoolUuid: string;
    selectedDate: string;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
}

export const BookableSlotsManager = ({
    schoolUuid,
    selectedDate,
    selectedInstructorUuid,
    instructors,
}: BookableSlotsManagerProps) => (
    <Card>
        <CardHeader>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-1">
                    <CardTitle>Podziel czas na sloty</CardTitle>
                    <CardDescription>
                        Wystawiaj kursantom konkretne bloki do rezerwacji.
                        Zakres musi dzielić się równo, żeby nie zostawiać pustych
                        przerw w grafiku instruktora.
                    </CardDescription>
                </div>
                <div className="text-muted-foreground flex items-center gap-2 text-sm">
                    <Clock3 className="size-4" aria-hidden="true" />
                    {getBookableSlotSummary('08:00', '10:00', '60')}
                </div>
            </div>
        </CardHeader>
        <CardContent>
            <BookableSlotsForm
                schoolUuid={schoolUuid}
                selectedDate={selectedDate}
                selectedInstructorUuid={selectedInstructorUuid}
                instructors={instructors}
            />
        </CardContent>
    </Card>
);
