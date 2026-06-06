import type { SelectOption } from '@/components/select';

import {
    getCoursePaymentStatusLabel,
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
    label: getCoursePaymentStatusLabel(value),
})) satisfies SelectOption[];

export const studentProgressOptions = [
    { value: 'practice_completed', label: 'Praktyka ukończona' },
    { value: 'practice_pending', label: 'Praktyka w toku' },
] satisfies SelectOption[];

export const studentSortOptions = [
    { value: 'name-asc', label: 'Nazwisko A-Z' },
    { value: 'name-desc', label: 'Nazwisko Z-A' },
    { value: 'newest', label: 'Najnowsi' },
    { value: 'oldest', label: 'Najstarsi' },
    { value: 'next-lesson', label: 'Najbliższa lekcja' },
    { value: 'practice-desc', label: 'Postęp praktyki' },
] satisfies SelectOption[];
