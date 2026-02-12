'use client';

import { Car, GraduationCap } from 'lucide-react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { cn } from '@/lib/cn';

import type { UserConnections } from '../lib/schemas';
import { InstructorSchoolsSection } from './instructor/InstructorSchoolsSection';
import { StudentCoursesSection } from './student/StudentCoursesSection';

interface ProfileConnectionsTabProps {
    initialConnections: UserConnections;
}

export const ProfileConnectionsTab = ({
    initialConnections,
}: ProfileConnectionsTabProps) => {
    return (
        <Tabs defaultValue="student" className="w-full">
            <TabsList className="bg-muted/50 mb-5 grid h-10 w-full grid-cols-2 rounded-xl">
                <TabsTrigger
                    value="student"
                    className={cn(
                        'flex items-center gap-1.5 rounded-lg text-sm',
                        'data-[state=active]:bg-card data-[state=active]:shadow-sm',
                        'data-[state=active]:font-bold',
                    )}
                >
                    <GraduationCap className="size-4" aria-hidden="true" />
                    Kursant
                </TabsTrigger>

                <TabsTrigger
                    value="instructor"
                    className={cn(
                        'flex items-center gap-1.5 rounded-lg text-sm',
                        'data-[state=active]:bg-card data-[state=active]:shadow-sm',
                        'data-[state=active]:font-bold',
                    )}
                >
                    <Car className="size-4" aria-hidden="true" />
                    Instruktor
                </TabsTrigger>
            </TabsList>

            <TabsContent value="student" className="mt-0">
                <StudentCoursesSection
                    courses={initialConnections.studentCourses}
                />
            </TabsContent>

            <TabsContent value="instructor" className="mt-0">
                <InstructorSchoolsSection
                    schools={initialConnections.instructorAffiliations}
                />
            </TabsContent>
        </Tabs>
    );
};
