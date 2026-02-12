'use client';

import { useId, useMemo } from 'react';

import type { UserConnections } from '../lib/schemas';
import { InstructorAffiliationsSection } from './InstructorAffiliationsSection';
import { StudentCoursesSection } from './StudentCoursesSection';

interface ProfileConnectionsTabProps {
    initialConnections: UserConnections;
}

export const ProfileConnectionsTab = ({
    initialConnections,
}: ProfileConnectionsTabProps) => {
    const id = useId();
    const titleId = `${id}-profile-connections-title`;

    const sortedStudentCourses = useMemo(() => {
        return [...initialConnections.studentCourses].sort((a, b) => {
            if (a.status !== b.status) {
                if (a.status === 'ACTIVE') return -1;
                if (b.status === 'ACTIVE') return 1;
            }
            return b.startedAt.getTime() - a.startedAt.getTime();
        });
    }, [initialConnections.studentCourses]);

    return (
        <section aria-labelledby={titleId} className="space-y-6">
            <header className="space-y-1">
                <h2 id={titleId} className="text-lg leading-tight font-bold">
                    Połączenia
                </h2>
                <p className="text-muted-foreground text-sm">
                    Twoje kursy, szkoły i uprawnienia w ramach współpracy
                </p>
            </header>

            <StudentCoursesSection courses={sortedStudentCourses} />

            <InstructorAffiliationsSection
                affiliations={initialConnections.instructorAffiliations}
            />
        </section>
    );
};
