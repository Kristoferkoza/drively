import Link from 'next/link';

import { Clock, Phone, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';
import { safeGet } from '@/utils/safe-get';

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

// On the learner's own card an assigned instructor is the good outcome, unlike the
// waiting queue, where the shared map in `lib/status` reads it as neutral.
const WAIT_ESTIMATE_VARIANT: Record<
    StudentWaitEstimate['level'],
    BadgeVariant
> = {
    ASSIGNED: 'success',
    UNKNOWN: 'secondary',
    SHORT: 'success',
    MEDIUM: 'warning',
    LONG: 'warning',
    VERY_LONG: 'destructive',
};

const getWaitEstimateBadgeVariant = (
    level: StudentWaitEstimate['level'],
): BadgeVariant => safeGet(WAIT_ESTIMATE_VARIANT, level) ?? 'secondary';

// Scoped to students waiting for the same preferred instructor, a different
// measure from the school-wide queue tile. The backend never counts it once an
// instructor is assigned, so the label says so instead of showing a zero.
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

                {/* A waiting decision comes before anything that says all is set. */}
                <StudentInstructorProposalList
                    schoolSlug={schoolSlug}
                    courseUuid={courseUuid}
                    proposals={assignmentProposals}
                    canManageInstructor={canManageInstructor}
                />

                {/* The queue estimate is about a learner nobody teaches yet. */}
                {!instructor.assigned && (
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
                                <span>
                                    Pozycja: #{waitEstimate.queuePosition}
                                </span>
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
                )}

                {/* The backend says whether the reader is that instructor. */}
                {instructor.phone && !instructor.isViewer && (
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

                <StudentInstructorHistoryList history={assignmentHistory} />

                {canManageInstructor &&
                    (instructor.preferred.selected ? (
                        // The learner named somebody, so asking comes first and
                        // assigning second: the two used to sit side by side as
                        // equals, which read as two ways to do one thing.
                        <div className="space-y-4 border-t pt-4">
                            <div className="space-y-1">
                                <p className="text-sm font-bold">
                                    Kursant wybrał: {instructor.preferred.name}
                                </p>
                                <p className="text-muted-foreground text-sm">
                                    Żeby posadzić kogoś innego, wyślij
                                    propozycję. Kursant ją akceptuje i wtedy
                                    przypisanie dzieje się samo.
                                </p>
                            </div>
                            <StudentInstructorProposalForm
                                schoolSlug={schoolSlug}
                                courseUuid={courseUuid}
                                instructor={instructor}
                                options={instructorOptions}
                                hasPendingProposal={hasPendingProposal}
                            />

                            <div className="space-y-3 border-t pt-4">
                                <div className="space-y-1">
                                    <p className="text-sm font-bold">
                                        Przypisanie ręczne
                                    </p>
                                    <p className="text-muted-foreground text-sm">
                                        Posadzenie wybranego instruktora albo
                                        wyczyszczenie przypisania. Ktokolwiek
                                        inny wymaga powodu, który zostaje w
                                        historii kursu.
                                    </p>
                                </div>
                                <StudentInstructorAssignmentForm
                                    schoolSlug={schoolSlug}
                                    courseUuid={courseUuid}
                                    instructor={instructor}
                                    options={instructorOptions}
                                />
                            </div>
                        </div>
                    ) : (
                        // Nobody was picked, so there is nothing to propose an
                        // alternative to: the school simply assigns.
                        <div className="space-y-4 border-t pt-4">
                            <div className="space-y-1">
                                <p className="text-sm font-bold">
                                    Przypisanie instruktora
                                </p>
                                <p className="text-muted-foreground text-sm">
                                    Kursant nie wskazał instruktora i zostawił
                                    ten wybór szkole.
                                </p>
                            </div>
                            <StudentInstructorAssignmentForm
                                schoolSlug={schoolSlug}
                                courseUuid={courseUuid}
                                instructor={instructor}
                                options={instructorOptions}
                            />
                        </div>
                    ))}
            </CardContent>
        </Card>
    );
};
