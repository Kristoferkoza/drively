import { licenseCategories } from '@/lib/category/constants';
import type {
    CourseDocumentStatus,
    CourseDocumentType,
} from '@/lib/course-readiness/schemas';
import type { BadgeVariant } from '@/components/ui/badge';

export const documentCategoryOptions = licenseCategories.map((category) => ({
    value: category.code,
    label: `Kat. ${category.code}`,
}));

export const documentTypeOptions: { value: CourseDocumentType; label: string }[] = [
    { value: 'PKK', label: 'Numer PKK' },
    { value: 'MEDICAL_CERTIFICATE', label: 'Orzeczenie lekarskie' },
    { value: 'GUARDIAN_CONSENT', label: 'Zgoda rodzica/opiekuna' },
    { value: 'PSYCHOLOGICAL_CERTIFICATE', label: 'Orzeczenie psychologiczne' },
    { value: 'OTHER', label: 'Inny dokument' },
];

export const documentStatusOptions: {
    value: CourseDocumentStatus;
    label: string;
}[] = [
    { value: 'MISSING', label: 'Brak' },
    { value: 'RECEIVED', label: 'Otrzymany' },
    { value: 'NEEDS_CORRECTION', label: 'Do poprawy' },
    { value: 'ACCEPTED', label: 'Zaakceptowany' },
];

export const getDocumentStatusLabel = (status: CourseDocumentStatus): string => {
    switch (status) {
        case 'MISSING':
            return 'Brak';
        case 'RECEIVED':
        case 'PENDING':
            return 'Otrzymany';
        case 'NEEDS_CORRECTION':
        case 'REJECTED':
            return 'Do poprawy';
        case 'ACCEPTED':
            return 'Zaakceptowany';
    }
};

export const getDocumentStatusVariant = (
    status: CourseDocumentStatus,
): BadgeVariant => {
    switch (status) {
        case 'MISSING':
            return 'warning';
        case 'RECEIVED':
        case 'PENDING':
            return 'pending';
        case 'NEEDS_CORRECTION':
        case 'REJECTED':
            return 'destructive';
        case 'ACCEPTED':
            return 'success';
    }
};
