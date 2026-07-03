import type { SelectOption } from '@/components/select';

import type { DriverZoneReminderType } from '../../../lib/schemas';

export const REMINDER_TYPE_OPTIONS: {
    value: DriverZoneReminderType;
    label: string;
}[] = [
    { value: 'OC_INSURANCE', label: 'OC' },
    { value: 'TECHNICAL_INSPECTION', label: 'Przegląd techniczny' },
    { value: 'TIRE_CHANGE', label: 'Wymiana opon' },
    { value: 'MEDICAL_EXAM', label: 'Badanie lekarskie' },
    { value: 'LICENSE_EXPIRY', label: 'Ważność prawa jazdy' },
    { value: 'OTHER', label: 'Inny termin' },
];

export const REPEAT_INTERVAL_OPTIONS: SelectOption[] = [
    { value: '6', label: 'Co 6 miesięcy' },
    { value: '12', label: 'Co 12 miesięcy' },
    { value: '24', label: 'Co 24 miesiące' },
    { value: '36', label: 'Co 36 miesięcy' },
];

export const getReminderTypeLabel = (type: DriverZoneReminderType): string =>
    REMINDER_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? type;
