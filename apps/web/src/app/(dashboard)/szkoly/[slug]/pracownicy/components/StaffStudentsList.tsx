import Link from 'next/link';

import { Users } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';

import type { StaffMemberDetails } from '../lib/schemas';

interface StaffStudentsListProps {
    schoolSlug: string;
    students: StaffMemberDetails['activeStudents'];
}

export const StaffStudentsList = ({
    schoolSlug,
    students,
}: StaffStudentsListProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Aktywni kursanci</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
            {students.length > 0 ? (
                students.map((student) => (
                    <Link
                        key={student.uuid}
                        href={schoolRoutes.student.format({
                            schoolSlug,
                            courseUuid: student.uuid,
                        })}
                        className="hover:bg-muted block border-b py-3 transition last:border-0 last:pb-0"
                    >
                        <div className="font-bold">{student.fullName}</div>
                        <div className="text-muted-foreground text-xs">
                            {student.email} ·{' '}
                            {student.courseLabel || student.category}
                        </div>
                    </Link>
                ))
            ) : (
                <EmptyState
                    icon={Users}
                    title="Brak aktywnych kursantów"
                    description="Aktywni kursanci pojawią się tutaj, gdy ta osoba będzie mieć z nimi zaplanowane albo odbyte jazdy."
                    variant="inline"
                />
            )}
        </CardContent>
    </Card>
);
