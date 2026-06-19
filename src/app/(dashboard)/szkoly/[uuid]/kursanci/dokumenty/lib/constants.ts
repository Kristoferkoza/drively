import type { SelectOption } from '@/components/select';

import type {
    CourseDocumentStatus,
    CourseDocumentType,
} from '@/lib/course-readiness/schemas';
import { getDocumentStatusOptionLabel } from '@/lib/status/documents';

const documentStatusValues = [
    'MISSING',
    'RECEIVED',
    'PENDING',
    'NEEDS_CORRECTION',
    'ACCEPTED',
    'REJECTED',
] as const satisfies CourseDocumentStatus[];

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

export const documentStatusOptions = documentStatusValues.map((value) => ({
    value,
    label: getDocumentStatusOptionLabel(value),
})) satisfies SelectOption[];

export {
    getDocumentStatusLabel,
    getDocumentStatusVariant,
} from '@/lib/status/documents';
