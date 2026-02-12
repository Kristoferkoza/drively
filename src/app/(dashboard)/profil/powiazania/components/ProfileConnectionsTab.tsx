'use client';

import { Car, GraduationCap } from 'lucide-react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import type { UserConnections } from '../lib/schemas';
import { InstructorSchoolsSection } from './instructor/InstructorSchoolsSection';
import { StudentCoursesSection } from './student/StudentCoursesSection';

export const ProfileConnectionsTab = ({
    initialConnections,
}: {
    initialConnections: UserConnections;
}) => (
    <Tabs defaultValue="student">
        <TabsList>
            <TabsTrigger value="student">
                <GraduationCap className="size-4" aria-hidden="true" />
                Kursant
            </TabsTrigger>

            <TabsTrigger value="instructor">
                <Car className="size-4" aria-hidden="true" />
                Instruktor
            </TabsTrigger>
        </TabsList>

        <TabsContent value="student">
            <StudentCoursesSection
                courses={initialConnections.studentCourses}
            />
        </TabsContent>

        <TabsContent value="instructor">
            <InstructorSchoolsSection
                schools={initialConnections.instructorAffiliations}
            />
        </TabsContent>
    </Tabs>
);
