import type {
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
} from './schemas';

interface Option<T extends string> {
    value: T;
    label: string;
}

export const courseExamKindOptions: Option<CourseExamKind>[] = [
    { value: 'INTERNAL', label: 'Wewnętrzny' },
    { value: 'STATE', label: 'WORD' },
];

export const courseExamTypeOptions: Option<CourseExamType>[] = [
    { value: 'THEORY', label: 'Teoretyczny' },
    { value: 'PRACTICAL', label: 'Praktyczny' },
];

export const courseExamStatusOptions: Option<CourseExamStatus>[] = [
    { value: 'SCHEDULED', label: 'Zaplanowany' },
    { value: 'PASSED', label: 'Zdany' },
    { value: 'FAILED', label: 'Niezdany' },
    { value: 'CANCELLED', label: 'Odwołany' },
];

export {
    getCourseExamKindLabel,
    getCourseExamStatusLabel,
    getCourseExamStatusVariant,
    getCourseExamTypeLabel,
} from '@/lib/status/exams';
