import {
    CalendarDays,
    ClipboardCheck,
    History,
    LayoutDashboard,
    UserRound,
} from 'lucide-react';

import type { SelectOption } from '@/components/select';
import type { TabOption } from '@/components/tab-nav';

import { courseStatusSchema, getCourseStatusLabel } from '@/lib/status/courses';
import {
    courseSettlementStateSchema,
    getCourseSettlementFilterLabel,
} from '@/lib/status/payments';

// A learner's status is the status of their course, read off the same wire values.
export const studentStatusOptions = courseStatusSchema.options.map((value) => ({
    value,
    label: getCourseStatusLabel(value),
})) satisfies SelectOption[];

export const studentInstructorOptions = [
    { value: 'assigned', label: 'Z przypisanym instruktorem' },
    { value: 'unassigned', label: 'Bez instruktora' },
] satisfies SelectOption[];

export const studentPaymentOptions = courseSettlementStateSchema.options.map(
    (value) => ({ value, label: getCourseSettlementFilterLabel(value) }),
) satisfies SelectOption[];

export const studentProgressOptions = [
    { value: 'practice_completed', label: 'Praktyka ukończona' },
    { value: 'practice_pending', label: 'Praktyka w toku' },
    { value: 'first_lesson_pending', label: 'Bez pierwszej jazdy' },
] satisfies SelectOption[];

// The analytics pipeline's stages, in the order the journey reads. The backend
// owns which stage a course is in (`selectors/student_pipeline.py`); this list
// only names them.
export const studentStageOptions = [
    { value: 'NEW', label: 'Nowy zapis' },
    { value: 'PAYMENT', label: 'Płatność' },
    { value: 'FORMALITIES', label: 'Formalności' },
    { value: 'AWAITING_INSTRUCTOR', label: 'Oczekiwanie na instruktora' },
    { value: 'AWAITING_FIRST_LESSON', label: 'Oczekiwanie na pierwszą jazdę' },
    { value: 'ACTIVE_PRACTICE', label: 'Aktywna praktyka' },
    { value: 'EXAM_READY', label: 'Gotowy do egzaminu' },
    { value: 'AFTER_FAILED_EXAM', label: 'Po niezdanym egzaminie' },
    { value: 'FINISHED', label: 'Zakończony' },
    { value: 'SUSPENDED_OR_CANCELLED', label: 'Zawieszony lub anulowany' },
] satisfies SelectOption[];

// The receivables aging buckets, oldest debt last. The backend owns which bucket
// an instalment falls into (`selectors/receivables_aging.py`); this names them,
// and the address carries the Polish slug rather than the backend key.
const RECEIVABLES_BUCKETS = [
    { slug: 'niewymagalne', bucket: 'NOT_DUE', label: 'Niewymagalne' },
    {
        slug: 'po-terminie-1-7',
        bucket: 'OVERDUE_1_7',
        label: '1–7 dni po terminie',
    },
    {
        slug: 'po-terminie-8-30',
        bucket: 'OVERDUE_8_30',
        label: '8–30 dni po terminie',
    },
    {
        slug: 'po-terminie-31-60',
        bucket: 'OVERDUE_31_60',
        label: '31–60 dni po terminie',
    },
    {
        slug: 'po-terminie-ponad-60',
        bucket: 'OVERDUE_60_PLUS',
        label: 'Powyżej 60 dni po terminie',
    },
] as const;

export const studentReceivablesOptions = RECEIVABLES_BUCKETS.map(
    ({ slug, label }) => ({ value: slug, label }),
) satisfies SelectOption[];

/** The backend bucket for an address slug; none for a slug it does not know. */
export const toReceivablesBucket = (slug: string): string | undefined =>
    RECEIVABLES_BUCKETS.find((item) => item.slug === slug)?.bucket;

export const toReceivablesSlug = (bucket: string): string =>
    RECEIVABLES_BUCKETS.find((item) => item.bucket === bucket)?.slug ?? bucket;

export const studentSortOptions = [
    { value: 'name-asc', label: 'Nazwisko A-Z' },
    { value: 'name-desc', label: 'Nazwisko Z-A' },
    { value: 'newest', label: 'Najnowsi' },
    { value: 'oldest', label: 'Najstarsi' },
    { value: 'next-lesson', label: 'Najbliższa lekcja' },
    { value: 'practice-desc', label: 'Postęp praktyki' },
] satisfies SelectOption[];

const studentDetailTabValues = [
    'podsumowanie',
    'instruktor',
    'lekcje',
    'formalnosci',
    'historia',
] as const;

export type StudentDetailTabValue = (typeof studentDetailTabValues)[number];

export const defaultStudentDetailTab: StudentDetailTabValue = 'podsumowanie';

export const studentDetailTabOptions: TabOption[] = [
    {
        value: 'podsumowanie',
        label: 'Podsumowanie',
        icon: LayoutDashboard,
    },
    {
        value: 'instruktor',
        label: 'Instruktor',
        icon: UserRound,
    },
    {
        value: 'lekcje',
        label: 'Jazdy',
        icon: CalendarDays,
    },
    {
        value: 'formalnosci',
        label: 'Formalności',
        icon: ClipboardCheck,
    },
    {
        value: 'historia',
        label: 'Historia',
        icon: History,
    },
] satisfies TabOption[];

export const isStudentDetailTabValue = (
    value: string,
): value is StudentDetailTabValue =>
    studentDetailTabValues.includes(value as StudentDetailTabValue);

// Here and not in the client card: a server component reading a constant from
// a 'use client' module gets a client reference, not the string.
/** Where an overdue-instalment risk on the risks card lands. */
export const STUDENT_INSTALLMENTS_ANCHOR = 'harmonogram-rat';

// A 503 is the mail channel being down, and the backend says when to try again.
export const STUDENT_INVITATION_MUTATION = {
    key: 'sent',
    fallbackMessage: 'Nie udało się wysłać zaproszenia.',
    failureCode: 'SCHOOL_STUDENT_INVITATION_FAILED',
    refusalStatuses: [400, 403, 404, 503],
} as const;
