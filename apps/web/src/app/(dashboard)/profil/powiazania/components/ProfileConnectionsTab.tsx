'use client';

import { Car, GraduationCap } from 'lucide-react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import type { UserConnections } from '../lib/schemas';
import { InstructorSchoolsSection } from './instructor/InstructorSchoolsSection';
import { StudentCoursesSection } from './student/StudentCoursesSection';

export const ProfileConnectionsTab = ({
    connections,
}: {
    connections: UserConnections;
}) => {
    const defaultTab =
        connections.studentCourses.length === 0 ? 'instructor' : 'student';

    return (
        <Tabs defaultValue={defaultTab}>
            <TabsList>
                <TabsTrigger value="student">
                    <GraduationCap
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    Kursant
                </TabsTrigger>

                <TabsTrigger value="instructor">
                    <Car className="size-4 shrink-0" aria-hidden="true" />
                    Instruktor
                </TabsTrigger>
            </TabsList>

            <TabsContent value="student">
                <StudentCoursesSection courses={connections.studentCourses} />
            </TabsContent>

            <TabsContent value="instructor">
                <InstructorSchoolsSection
                    schools={connections.instructorAffiliations}
                    pendingJoinRequests={connections.pendingJoinRequests}
                />
            </TabsContent>
        </Tabs>
    );
};
