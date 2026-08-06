import {
    CalendarDays,
    ClipboardCheck,
    History,
    LayoutDashboard,
    UserRound,
} from 'lucide-react';

import type { SelectOption } from '@/components/select';
import type { TabOption } from '@/components/tab-nav';

import {
    getPaymentStatusFilterLabel,
    paymentStatusValues,
} from '@/lib/status/payments';
import {
    getStudentStatusLabel,
    studentStatusValues,
} from '@/lib/status/students';

export const studentStatusOptions = studentStatusValues.map((value) => ({
    value,
    label: getStudentStatusLabel(value),
})) satisfies SelectOption[];

export const studentInstructorOptions = [
    { value: 'assigned', label: 'Z przypisanym instruktorem' },
    { value: 'unassigned', label: 'Bez instruktora' },
] satisfies SelectOption[];

export const studentPaymentOptions = paymentStatusValues.map((value) => ({
    value,
    label: getPaymentStatusFilterLabel(value),
})) satisfies SelectOption[];

export const studentProgressOptions = [
    { value: 'practice_completed', label: 'Praktyka ukończona' },
    { value: 'practice_pending', label: 'Praktyka w toku' },
] satisfies SelectOption[];

// L26-AN-10: the analytics pipeline's stages, in the order the journey reads.
// Kept in step with `STAGE_DISPLAY_ORDER` in
// `apps/backend/apps/schools/selectors/student_pipeline.py` — the backend owns
// which stage a course is in, this list only names them.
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

// L26-AN-10 slice 3/8: the receivables aging buckets, oldest debt last. Kept
// in step with `BUCKETS` in
// `apps/backend/apps/schools/selectors/receivables_aging.py`: the backend owns
// which bucket an instalment falls into, this list only names them.
export const studentReceivablesOptions = [
    { value: 'NOT_DUE', label: 'Niewymagalne' },
    { value: 'OVERDUE_1_7', label: '1-7 dni po terminie' },
    { value: 'OVERDUE_8_30', label: '8-30 dni po terminie' },
    { value: 'OVERDUE_31_60', label: '31-60 dni po terminie' },
    { value: 'OVERDUE_60_PLUS', label: 'Powyżej 60 dni po terminie' },
] satisfies SelectOption[];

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
        label: 'Lekcje',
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
