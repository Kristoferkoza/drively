'use client';

import { useCallback, useState } from 'react';

import { Edit, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

import type { CourseExam } from '@/lib/course-exams/schemas';

import type { SchoolStudent } from '../../kursanci/lib/schemas';
import { ExamForm } from './ExamForm';

interface ExamDialogProps {
    schoolUuid: string;
    students: SchoolStudent[];
    exam?: CourseExam;
}

export const ExamDialog = ({
    schoolUuid,
    students,
    exam,
}: ExamDialogProps) => {
    const [open, setOpen] = useState(false);
    const TriggerIcon = exam ? Edit : Plus;
    const closeDialog = useCallback(() => setOpen(false), []);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant={exam ? 'outline' : 'default'}>
                    <TriggerIcon
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    {exam ? 'Edytuj' : 'Dodaj egzamin'}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>
                        {exam
                            ? 'Edytuj egzamin wewnętrzny'
                            : 'Dodaj egzamin wewnętrzny'}
                    </DialogTitle>
                    <DialogDescription>
                        {exam
                            ? 'Zaktualizuj termin, status, wynik albo notatkę egzaminu wewnętrznego kursanta.'
                            : 'Dodaj egzamin wewnętrzny dla wybranego kursanta. Terminy WORD pozostają poza edycją pracowników szkoły.'}
                    </DialogDescription>
                </DialogHeader>

                <ExamForm
                    schoolUuid={schoolUuid}
                    students={students}
                    exam={exam}
                    onSuccess={closeDialog}
                />
            </DialogContent>
        </Dialog>
    );
};
