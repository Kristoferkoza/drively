import { Clock, Phone, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type {
    SchoolStudentDetail,
    StudentInstructorAssignmentHistory,
    StudentInstructorOption,
} from '../lib/schemas';
import { StudentInstructorAssignmentForm } from './StudentInstructorAssignmentForm';
import { StudentInstructorHistoryList } from './StudentInstructorHistoryList';

interface StudentInstructorCardProps {
    schoolUuid: string;
    courseUuid: string;
    instructor: SchoolStudentDetail['instructor'];
    assignmentHistory?: StudentInstructorAssignmentHistory[];
    instructorOptions?: StudentInstructorOption[];
    canManageInstructor?: boolean;
}

export const StudentInstructorCard = ({
    schoolUuid,
    courseUuid,
    instructor,
    assignmentHistory = [],
    instructorOptions = [],
    canManageInstructor = false,
}: StudentInstructorCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Instruktor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                    <IconText icon={User} className="gap-2 font-bold">
                        {instructor.name}
                    </IconText>
                    <Badge
                        variant={instructor.assigned ? 'success' : 'secondary'}
                        showIcon={false}
                    >
                        {instructor.assigned ? 'Przypisany' : 'Oczekuje'}
                    </Badge>
                </div>
                {instructor.preferred.selected && (
                    <IconText
                        icon={Clock}
                        className="text-muted-foreground gap-2 text-sm"
                    >
                        Preferencja kursanta: {instructor.preferred.name}
                    </IconText>
                )}
                {instructor.assignmentNote && (
                    <p className="text-muted-foreground text-sm">
                        {instructor.assignmentNote}
                    </p>
                )}
            </div>

            {instructor.phone && (
                <Button variant="outline" className="w-full" asChild>
                    <a href={`tel:${instructor.phone.replace(/\s/g, '')}`}>
                        <Phone className="size-4 shrink-0" aria-hidden="true" />
                        Zadzwoń do instruktora
                    </a>
                </Button>
            )}

            <StudentInstructorHistoryList history={assignmentHistory} />

            {canManageInstructor && (
                <StudentInstructorAssignmentForm
                    schoolUuid={schoolUuid}
                    courseUuid={courseUuid}
                    instructor={instructor}
                    options={instructorOptions}
                />
            )}
        </CardContent>
    </Card>
);
