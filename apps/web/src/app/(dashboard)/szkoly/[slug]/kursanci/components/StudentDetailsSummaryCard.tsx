import type { ReactNode } from 'react';
import Link from 'next/link';

import {
    Cake,
    Calendar,
    Car,
    Mail,
    MessageCircle,
    Phone,
    UserRound,
    type LucideIcon,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';

import type { SchoolStudentDetail } from '../lib/schemas';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import { StudentBirthDateDialog } from './StudentBirthDateDialog';
import { StudentStatusBadge } from './StudentStatusBadge';

interface StudentDetailsSummaryCardProps {
    schoolSlug: string;
    courseUuid: string;
    student: SchoolStudentDetail;
    canOpenChat?: boolean;
    canManageStudents?: boolean;
}

export const StudentDetailsSummaryCard = ({
    schoolSlug,
    courseUuid,
    student,
    canOpenChat = false,
    canManageStudents = false,
}: StudentDetailsSummaryCardProps) => (
    <Card marker>
        {/* The name and the course now sit in the page title, so the card
            carries what the title cannot: the two states of the enrolment. */}
        <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
                <CardTitle as="h2" className="sr-only">
                    Stan kursu: {student.fullName}
                </CardTitle>
                <StudentStatusBadge status={student.status} />
                <PaymentStatusBadge status={student.payment.status} />
            </div>
        </CardHeader>

        <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <SummaryItem label="Kategoria" icon={Car}>
                    Kat. {student.category}
                </SummaryItem>
                <SummaryItem label="Start kursu" icon={Calendar}>
                    <DateTime date={student.startedAt} />
                </SummaryItem>
                <SummaryItem label="Instruktor" icon={UserRound}>
                    {student.instructor.name}
                </SummaryItem>
                <SummaryItem label="Najbliższa lekcja" icon={Calendar}>
                    {student.nextLessonAt ? (
                        <DateTime
                            date={student.nextLessonAt}
                            format="datetime"
                        />
                    ) : (
                        'Brak zaplanowanej lekcji'
                    )}
                </SummaryItem>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <Button variant="outline" size="sm" asChild icon={Mail}>
                    <a href={`mailto:${student.email}`}>{student.email}</a>
                </Button>
                {student.phoneNumber && (
                    <Button variant="outline" size="sm" asChild icon={Phone}>
                        <a
                            href={`tel:${student.phoneNumber.replace(/\s/g, '')}`}
                        >
                            {student.phoneNumber}
                        </a>
                    </Button>
                )}
                {student.birthDate && (
                    <IconText
                        icon={Cake}
                        size="sm"
                        className="text-sm sm:self-center"
                    >
                        Data urodzenia: <DateTime date={student.birthDate} />
                    </IconText>
                )}
                {canManageStudents ? (
                    <StudentBirthDateDialog
                        schoolSlug={schoolSlug}
                        courseUuid={courseUuid}
                        hasBirthDate={student.birthDate !== null}
                    />
                ) : (
                    !student.birthDate && (
                        <IconText
                            icon={Cake}
                            size="sm"
                            className="text-muted-foreground text-sm sm:self-center"
                        >
                            Brak daty urodzenia
                        </IconText>
                    )
                )}
                {canOpenChat && (
                    <Button
                        variant="outline"
                        size="sm"
                        asChild
                        icon={MessageCircle}
                    >
                        <Link
                            href={schoolRoutes.messageThread.format({
                                schoolSlug,
                                enrollmentUuid: courseUuid,
                            })}
                        >
                            Wiadomości
                        </Link>
                    </Button>
                )}
            </div>
        </CardContent>
    </Card>
);

interface SummaryItemProps {
    label: string;
    icon: LucideIcon;
    children: ReactNode;
}

const SummaryItem = ({ label, icon, children }: SummaryItemProps) => (
    <div className="rounded-none border p-3">
        <p className="font-heading text-label text-muted-foreground mb-1 uppercase">
            {label}
        </p>
        <IconText icon={icon} size="sm" className="text-sm font-bold">
            {children}
        </IconText>
    </div>
);
