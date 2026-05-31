import {
    Calendar,
    CalendarCheck,
    Car,
    CreditCard,
    Mail,
    Phone,
    Shield,
    StickyNote,
    User,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { CourseReadinessCard } from '@/components/course-readiness/CourseReadinessCard';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import {
    getCourseExamKindLabel,
    getCourseExamStatusLabel,
    getCourseExamStatusVariant,
    getCourseExamTypeLabel,
} from '@/lib/status/exams';
import {
    getLessonStatusLabel,
    getLessonStatusVariant,
} from '@/lib/status/lessons';
import type { FormState } from '@/types/formState';
import { formatPriceWithCurrency } from '@/utils/price';

import type { SchoolStudentDetail } from '../lib/schemas';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import { ProgressSummary } from './ProgressSummary';
import { StudentStatusBadge } from './StudentStatusBadge';

interface StudentCourseDetailsProps {
    student: SchoolStudentDetail;
    readiness: CourseReadiness;
    canManageReadiness: boolean;
    updateReadinessAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
    uploadDocumentAction?: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const StudentCourseDetails = ({
    student,
    readiness,
    canManageReadiness,
    updateReadinessAction,
    uploadDocumentAction,
}: StudentCourseDetailsProps) => (
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
            <CardHeader className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>{student.fullName}</CardTitle>
                    <Badge variant="primary" showIcon={false}>
                        Kat. {student.category}
                    </Badge>
                    <StudentStatusBadge status={student.status} />
                    <PaymentStatusBadge status={student.payment.status} />
                </div>
                <p className="text-muted-foreground text-sm">
                    {student.courseLabel ||
                        `Kurs kategorii ${student.category}`}
                </p>
            </CardHeader>

            <CardContent className="space-y-5">
                <div className="grid gap-3 md:grid-cols-3">
                    <div className="rounded-xl border p-4">
                        <IconText icon={Calendar} className="text-sm font-bold">
                            Start kursu
                        </IconText>
                        <div className="mt-2 text-sm">
                            <DateTime date={student.startedAt} />
                        </div>
                    </div>
                    <div className="rounded-xl border p-4">
                        <IconText icon={Calendar} className="text-sm font-bold">
                            Najbliższa lekcja
                        </IconText>
                        <div className="mt-2 text-sm">
                            {student.nextLessonAt ? (
                                <DateTime
                                    date={student.nextLessonAt}
                                    format="datetime"
                                />
                            ) : (
                                'Brak zaplanowanej lekcji'
                            )}
                        </div>
                    </div>
                    <div className="rounded-xl border p-4">
                        <IconText
                            icon={CreditCard}
                            className="text-sm font-bold"
                        >
                            Wartość kursu
                        </IconText>
                        <div className="mt-2 text-sm">
                            {formatPriceWithCurrency(student.totalPrice)}
                        </div>
                    </div>
                </div>

                <div className="space-y-3 rounded-xl border p-4">
                    <h2 className="text-sm font-bold">Postęp kursu</h2>
                    <ProgressSummary
                        label="Teoria"
                        value={student.progress.theory}
                    />
                    <ProgressSummary
                        label="Pierwsza pomoc"
                        value={student.progress.firstAid}
                    />
                    <ProgressSummary
                        label="Praktyka"
                        value={student.progress.practice}
                    />
                </div>

                <CourseReadinessCard
                    readiness={readiness}
                    editable={canManageReadiness}
                    formAction={
                        canManageReadiness ? updateReadinessAction : undefined
                    }
                    uploadDocumentAction={uploadDocumentAction}
                />

                <div className="space-y-3 rounded-xl border p-4">
                    <IconText
                        icon={CalendarCheck}
                        className="text-sm font-bold"
                    >
                        Egzaminy
                    </IconText>
                    {student.exams.length > 0 ? (
                        <div className="space-y-2">
                            {student.exams.map((exam) => (
                                <div
                                    key={exam.uuid}
                                    className="bg-muted flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="space-y-1 text-sm">
                                        <div className="font-bold">
                                            {getCourseExamKindLabel(
                                                exam.examKind,
                                            )}{' '}
                                            ·{' '}
                                            {getCourseExamTypeLabel(
                                                exam.examType,
                                            )}
                                        </div>
                                        <div className="text-muted-foreground text-xs">
                                            {exam.scheduledAt ? (
                                                <DateTime
                                                    date={exam.scheduledAt}
                                                    format="datetime"
                                                />
                                            ) : (
                                                'Bez terminu'
                                            )}
                                            {exam.theoryPoints !== null
                                                ? ` · ${exam.theoryPoints}/74 pkt`
                                                : ''}
                                        </div>
                                        {exam.resultNote ? (
                                            <div className="text-muted-foreground text-xs">
                                                {exam.resultNote}
                                            </div>
                                        ) : null}
                                    </div>
                                    <Badge
                                        variant={getCourseExamStatusVariant(
                                            exam.status,
                                        )}
                                        showIcon={false}
                                    >
                                        {getCourseExamStatusLabel(exam.status)}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Brak egzaminów przypisanych do tego kursu.
                        </p>
                    )}
                </div>

                <div className="space-y-3 rounded-xl border p-4">
                    <h2 className="text-sm font-bold">Dokumenty</h2>
                    {student.documents.length > 0 ? (
                        <div className="space-y-2">
                            {student.documents.map((document) => (
                                <div
                                    key={document.uuid}
                                    className="bg-muted flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="space-y-1 text-sm">
                                        <div className="font-bold">
                                            {document.typeLabel}
                                        </div>
                                        <div className="text-muted-foreground text-xs">
                                            {document.documentNumber ||
                                                document.typeDescription}
                                        </div>
                                    </div>
                                    <Badge
                                        variant={
                                            document.status === 'ACCEPTED'
                                                ? 'success'
                                                : 'secondary'
                                        }
                                        showIcon={false}
                                    >
                                        {document.status}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Brak dokumentów przypisanych do kursu.
                        </p>
                    )}
                </div>

                <div className="space-y-3 rounded-xl border p-4">
                    <h2 className="text-sm font-bold">Płatności</h2>
                    {student.payments.length > 0 ? (
                        <div className="space-y-2">
                            {student.payments.map((payment) => (
                                <div
                                    key={payment.uuid}
                                    className="bg-muted flex items-center justify-between rounded-lg p-3 text-sm"
                                >
                                    <div>
                                        <div className="font-bold">
                                            {formatPriceWithCurrency(
                                                payment.amount,
                                            )}
                                        </div>
                                        <div className="text-muted-foreground text-xs">
                                            {payment.paidAt ? (
                                                <DateTime
                                                    date={payment.paidAt}
                                                    format="datetime"
                                                />
                                            ) : (
                                                'Brak daty płatności'
                                            )}
                                        </div>
                                    </div>
                                    <PaymentStatusBadge
                                        status={payment.status}
                                    />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Brak zaksięgowanych płatności dla tego kursu.
                        </p>
                    )}
                </div>

                <div className="space-y-3 rounded-xl border p-4">
                    <h2 className="text-sm font-bold">Ostatnie lekcje</h2>
                    {student.recentLessons.length > 0 ? (
                        <div className="space-y-2">
                            {student.recentLessons.map((lesson) => (
                                <div
                                    key={lesson.uuid}
                                    className="bg-muted flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="space-y-1 text-sm">
                                        <div className="font-bold">
                                            <DateTime date={lesson.date} /> ·{' '}
                                            {lesson.startTime.slice(0, 5)}-
                                            {lesson.endTime.slice(0, 5)}
                                        </div>
                                        <div className="text-muted-foreground text-xs">
                                            {lesson.instructorName} ·{' '}
                                            {lesson.vehicleName}
                                        </div>
                                    </div>
                                    <Badge
                                        variant={getLessonStatusVariant(
                                            lesson.status,
                                        )}
                                        showIcon={false}
                                    >
                                        {getLessonStatusLabel(lesson.status)}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Ten kursant nie ma jeszcze lekcji w systemie.
                        </p>
                    )}
                </div>
            </CardContent>
        </Card>

        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Dane kursanta</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <IconText icon={Mail} className="gap-2">
                        {student.email}
                    </IconText>
                    {student.phoneNumber && (
                        <Button variant="outline" className="w-full" asChild>
                            <a
                                href={`tel:${student.phoneNumber.replace(/\s/g, '')}`}
                            >
                                <Phone
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                Zadzwoń do kursanta
                            </a>
                        </Button>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Instruktor</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <IconText icon={User} className="gap-2 font-bold">
                        {student.instructor.name}
                    </IconText>
                    {student.instructor.phone && (
                        <Button variant="outline" className="w-full" asChild>
                            <a
                                href={`tel:${student.instructor.phone.replace(/\s/g, '')}`}
                            >
                                <Phone
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                Zadzwoń do instruktora
                            </a>
                        </Button>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Notatki szkoły</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    <IconText icon={StickyNote}>
                        {student.schoolNotes ||
                            'Brak notatek dla tego kursanta.'}
                    </IconText>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Podsumowanie lekcji</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    <IconText icon={Car}>
                        Zaplanowane: {student.lessons.scheduled}
                    </IconText>
                    <IconText icon={Shield}>
                        Zakończone: {student.lessons.completed}
                    </IconText>
                    <IconText icon={Car}>
                        Odwołane: {student.lessons.cancelled}
                    </IconText>
                </CardContent>
            </Card>
        </div>
    </div>
);
