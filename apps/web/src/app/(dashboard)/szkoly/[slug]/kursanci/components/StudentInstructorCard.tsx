import Link from 'next/link';

import { Clock, Phone, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';

import type {
    SchoolStudentDetail,
    StudentInstructorAssignmentHistory,
    StudentInstructorAssignmentProposal,
    StudentInstructorOption,
    StudentWaitEstimate,
} from '../lib/schemas';
import { StudentInstructorAssignmentForm } from './StudentInstructorAssignmentForm';
import { StudentInstructorHistoryList } from './StudentInstructorHistoryList';
import { StudentInstructorProposalForm } from './StudentInstructorProposalForm';
import { StudentInstructorProposalList } from './StudentInstructorProposalList';

const getWaitEstimateBadgeVariant = (
    level: StudentWaitEstimate['level'],
): BadgeVariant => {
    if (level === 'VERY_LONG') return 'destructive';
    if (level === 'LONG' || level === 'MEDIUM') return 'warning';
    if (level === 'SHORT' || level === 'ASSIGNED') return 'success';
    return 'secondary';
};

// QA-WEB-050: this count is scoped to students waiting for the same preferred
// instructor as this one, which is a different measure than the "OCZEKUJĄCY"
// tile on the queue list (active students without any assigned instructor,
// school-wide). The backend never counts it once an instructor is assigned or
// while the student has not indicated a preferred instructor, so the label
// says explicitly that the figure does not apply instead of showing a zero
// that reads as a real, contradicting measurement.
const getPreferredInstructorWaitValue = (
    waitEstimate: StudentWaitEstimate,
): string => {
    if (waitEstimate.level === 'ASSIGNED') return 'Nie dotyczy';
    if (waitEstimate.level === 'UNKNOWN') return 'Nie wskazano';
    return String(waitEstimate.waitingStudentsCount);
};

interface StudentInstructorCardProps {
    schoolSlug: string;
    courseUuid: string;
    instructor: SchoolStudentDetail['instructor'];
    waitEstimate: StudentWaitEstimate;
    assignmentHistory?: StudentInstructorAssignmentHistory[];
    assignmentProposals?: StudentInstructorAssignmentProposal[];
    instructorOptions?: StudentInstructorOption[];
    canManageInstructor?: boolean;
}

export const StudentInstructorCard = ({
    schoolSlug,
    courseUuid,
    instructor,
    waitEstimate,
    assignmentHistory = [],
    assignmentProposals = [],
    instructorOptions = [],
    canManageInstructor = false,
}: StudentInstructorCardProps) => {
    const hasPendingProposal = assignmentProposals.some(
        (proposal) => proposal.isActive,
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle as="h2">Instruktor</CardTitle>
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

                <div className="bg-muted/40 space-y-2 rounded-none border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold">
                            Szacowanie kolejki
                        </span>
                        <Badge
                            variant={getWaitEstimateBadgeVariant(
                                waitEstimate.level,
                            )}
                        >
                            {waitEstimate.label}
                        </Badge>
                    </div>
                    <p className="text-muted-foreground text-sm">
                        {waitEstimate.description}
                    </p>
                    <div className="text-muted-foreground flex flex-wrap gap-3 text-xs">
                        {waitEstimate.queuePosition && (
                            <span>Pozycja: #{waitEstimate.queuePosition}</span>
                        )}
                        <span>
                            Czekający na wybranego instruktora:{' '}
                            {getPreferredInstructorWaitValue(waitEstimate)}
                        </span>
                        {waitEstimate.instructorActiveStudentsCount !==
                            null && (
                            <span>
                                Aktywni u instruktora:{' '}
                                {waitEstimate.instructorActiveStudentsCount}
                            </span>
                        )}
                    </div>
                    {instructor.preferred.uuid && !instructor.assigned && (
                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            icon={Clock}
                        >
                            <Link
                                href={schoolRoutes.preferredInstructorQueue.format(
                                    {
                                        schoolSlug,
                                        instructorUuid:
                                            instructor.preferred.uuid,
                                    },
                                )}
                            >
                                Zobacz kolejkę instruktora
                            </Link>
                        </Button>
                    )}
                </div>

                {instructor.phone && (
                    <Button
                        variant="outline"
                        className="w-full"
                        asChild
                        icon={Phone}
                    >
                        <a href={`tel:${instructor.phone.replace(/\s/g, '')}`}>
                            Zadzwoń do instruktora
                        </a>
                    </Button>
                )}

                <StudentInstructorProposalList
                    schoolSlug={schoolSlug}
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
                            schoolSlug={schoolSlug}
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
                                schoolSlug={schoolSlug}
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
