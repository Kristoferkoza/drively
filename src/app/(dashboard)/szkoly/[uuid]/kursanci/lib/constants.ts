import { licenseCategories } from '@/lib/category/constants';

export const studentCategoryOptions = licenseCategories.map((category) => ({
    value: category.code,
    label: `Kat. ${category.code}`,
}));

export const studentStatusOptions = [
    { value: 'ACTIVE', label: 'Aktywny' },
    { value: 'SUSPENDED', label: 'Wstrzymany' },
    { value: 'INACTIVE', label: 'Zakończony' },
];

export const studentInstructorOptions = [
    { value: 'assigned', label: 'Z przypisanym instruktorem' },
    { value: 'unassigned', label: 'Bez instruktora' },
];

export const studentPaymentOptions = [
    { value: 'SUCCEEDED', label: 'Opłacony' },
    { value: 'FAILED', label: 'Płatność odrzucona' },
    { value: 'MISSING', label: 'Brak płatności' },
];

export const studentProgressOptions = [
    { value: 'practice_completed', label: 'Praktyka ukończona' },
    { value: 'practice_pending', label: 'Praktyka w toku' },
];

export const studentSortOptions = [
    { value: 'name-asc', label: 'Nazwisko A-Z' },
    { value: 'name-desc', label: 'Nazwisko Z-A' },
    { value: 'newest', label: 'Najnowsi' },
    { value: 'oldest', label: 'Najstarsi' },
    { value: 'next-lesson', label: 'Najbliższa lekcja' },
    { value: 'practice-desc', label: 'Postęp praktyki' },
];
