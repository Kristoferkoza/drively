import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import {
    StudentCourseDetails,
    type StudentDetailTabProps,
} from '../components/StudentCourseDetails';
import { StudentFormalitiesTab } from '../components/StudentFormalitiesTab';
import { StudentInstructorTab } from '../components/StudentInstructorTab';
import { StudentLessonsTab } from '../components/StudentLessonsTab';
import { StudentSummaryTab } from '../components/StudentSummaryTab';
import { StudentTimelineCard } from '../components/StudentTimelineCard';
import { getSchoolStudent } from '../lib/api/students';
import type { StudentDetailTabValue } from '../lib/constants';

const renderStudentDetailTab = (
    tab: StudentDetailTabValue,
    props: StudentDetailTabProps,
): ReactNode => {
    switch (tab) {
        case 'podsumowanie':
            return <StudentSummaryTab {...props} />;
        case 'instruktor':
            return <StudentInstructorTab {...props} />;
        case 'lekcje':
            return <StudentLessonsTab {...props} />;
        case 'formalnosci':
            return <StudentFormalitiesTab {...props} />;
        case 'historia':
            return <StudentTimelineCard timeline={props.student.timeline} />;
        default: {
            const unhandled: never = tab;
            return unhandled;
        }
    }
};

interface StudentDetailsPageContentProps {
    slug: string;
    courseuuid: string;
    activeTab: StudentDetailTabValue;
    openSchedulingOnMount: boolean;
}

export const StudentDetailsPageContent = async ({
    slug,
    courseuuid,
    activeTab,
    openSchedulingOnMount,
}: StudentDetailsPageContentProps) => {
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const student = await getSchoolStudent(slug, courseuuid);
    if (!student) notFound();

    return (
        <div className="space-y-6">
            {/* The person is the subject of this screen, so the person is the
                page title. "Szczegóły kursanta" named the kind of page, not the
                object, and pushed the only name that matters into a card. */}
            <DashboardHeader
                title={student.fullName}
                description={
                    student.courseLabel || `Kurs kategorii ${student.category}`
                }
                backLinkHref={schoolRoutes.students.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do kursantów"
            />

            <StudentCourseDetails
                schoolSlug={slug}
                courseUuid={courseuuid}
                student={student}
                access={access}
            >
                {renderStudentDetailTab(activeTab, {
                    schoolSlug: slug,
                    courseUuid: courseuuid,
                    student,
                    access,
                    openSchedulingOnMount,
                })}
            </StudentCourseDetails>
        </div>
    );
};
