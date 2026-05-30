import type {
    CourseDocumentStatus,
    CourseDocumentType,
} from '@/lib/course-readiness/schemas';

export const documentTypeOptions: {
    value: CourseDocumentType;
    label: string;
}[] = [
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
    { value: 'PENDING', label: 'Do weryfikacji' },
    { value: 'NEEDS_CORRECTION', label: 'Do poprawy' },
    { value: 'ACCEPTED', label: 'Zaakceptowany' },
    { value: 'REJECTED', label: 'Odrzucony' },
];

export {
    getDocumentStatusLabel,
    getDocumentStatusVariant,
} from '@/lib/status/documents';
