import type { ReactNode } from 'react';
import Link from 'next/link';

import {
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
import { StudentStatusBadge } from './StudentStatusBadge';

interface StudentDetailsSummaryCardProps {
    schoolSlug: string;
    courseUuid: string;
    student: SchoolStudentDetail;
    canOpenChat?: boolean;
}

export const StudentDetailsSummaryCard = ({
    schoolSlug,
    courseUuid,
    student,
    canOpenChat = false,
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
                <Button variant="outline" size="sm" asChild>
                    <a href={`mailto:${student.email}`}>
                        <Mail className="size-4 shrink-0" aria-hidden="true" />
                        {student.email}
                    </a>
                </Button>
                {student.phoneNumber && (
                    <Button variant="outline" size="sm" asChild>
                        <a
                            href={`tel:${student.phoneNumber.replace(/\s/g, '')}`}
                        >
                            <Phone
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {student.phoneNumber}
                        </a>
                    </Button>
                )}
                {canOpenChat && (
                    <Button variant="outline" size="sm" asChild>
                        <Link
                            href={schoolRoutes.messageThread.format({
                                schoolSlug,
                                enrollmentUuid: courseUuid,
                            })}
                        >
                            <MessageCircle
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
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
