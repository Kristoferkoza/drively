import { Clock, Phone, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type {
    SchoolStudentDetail,
    StudentInstructorAssignmentHistory,
    StudentInstructorAssignmentProposal,
    StudentInstructorOption,
} from '../lib/schemas';
import { StudentInstructorAssignmentForm } from './StudentInstructorAssignmentForm';
import { StudentInstructorHistoryList } from './StudentInstructorHistoryList';
import { StudentInstructorProposalForm } from './StudentInstructorProposalForm';
import { StudentInstructorProposalList } from './StudentInstructorProposalList';

interface StudentInstructorCardProps {
    schoolUuid: string;
    courseUuid: string;
    instructor: SchoolStudentDetail['instructor'];
    assignmentHistory?: StudentInstructorAssignmentHistory[];
    assignmentProposals?: StudentInstructorAssignmentProposal[];
    instructorOptions?: StudentInstructorOption[];
    canManageInstructor?: boolean;
}

export const StudentInstructorCard = ({
    schoolUuid,
    courseUuid,
    instructor,
    assignmentHistory = [],
    assignmentProposals = [],
    instructorOptions = [],
    canManageInstructor = false,
}: StudentInstructorCardProps) => {
    const hasPendingProposal = assignmentProposals.some(
        (proposal) => proposal.status === 'PENDING',
    );

    return (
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
                            variant={
                                instructor.assigned ? 'success' : 'secondary'
                            }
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
                            <Phone
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Zadzwoń do instruktora
                        </a>
                    </Button>
                )}

                <StudentInstructorProposalList
                    schoolUuid={schoolUuid}
                    courseUuid={courseUuid}
                    proposals={assignmentProposals}
                    canManageInstructor={canManageInstructor}
                />

                <StudentInstructorHistoryList history={assignmentHistory} />

                {canManageInstructor && (
                    <div className="space-y-4 border-t pt-4">
                        <div className="space-y-1">
                            <p className="text-sm font-bold">
                                Przypisanie instruktora
                            </p>
                            <p className="text-muted-foreground text-sm">
                                Ręcznie przypisz instruktora albo wyczyść obecne
                                przypisanie.
                            </p>
                        </div>
                        <StudentInstructorAssignmentForm
                            schoolUuid={schoolUuid}
                            courseUuid={courseUuid}
                            instructor={instructor}
                            options={instructorOptions}
                        />

                        <div className="space-y-3 border-t pt-4">
                            <div className="space-y-1">
                                <p className="text-sm font-bold">
                                    Propozycja alternatywnego instruktora
                                </p>
                                <p className="text-muted-foreground text-sm">
                                    Wyślij kursantowi propozycję innego
                                    instruktora bez natychmiastowej zmiany
                                    przypisania.
                                </p>
                            </div>
                            <StudentInstructorProposalForm
                                schoolUuid={schoolUuid}
                                courseUuid={courseUuid}
                                instructor={instructor}
                                options={instructorOptions}
                                hasPendingProposal={hasPendingProposal}
                            />
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
