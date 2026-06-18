import type {
    SchoolServiceFulfillmentType,
    SchoolServiceType,
} from './schemas';

interface ServiceOption<TValue extends string> {
    value: TValue;
    label: string;
}

export const SCHOOL_SERVICE_TYPE_OPTIONS: ServiceOption<SchoolServiceType>[] = [
    { value: 'DRIVING_HOURS', label: 'Jazdy' },
    { value: 'EXAM_CAR_RENTAL', label: 'Pojazd na egzamin' },
    { value: 'MEDICAL_EXAM', label: 'Badania lekarskie' },
    { value: 'PSYCHOLOGICAL_EXAM', label: 'Badania psychologiczne' },
    { value: 'FIRST_AID', label: 'Pierwsza pomoc' },
    { value: 'E_LEARNING', label: 'E-learning' },
    { value: 'MATERIALS', label: 'Materiały' },
    { value: 'VEHICLE_RENTAL', label: 'Wypożyczenie pojazdu' },
    { value: 'GEAR_RENTAL', label: 'Wypożyczenie wyposażenia' },
    { value: 'STORAGE', label: 'Przechowywanie' },
    { value: 'ADMIN_FEE', label: 'Opłata organizacyjna' },
    { value: 'OTHER', label: 'Inna usługa' },
];

export const SCHOOL_SERVICE_FULFILLMENT_OPTIONS: ServiceOption<SchoolServiceFulfillmentType>[] =
    [
        { value: 'MANUAL_FULFILLMENT', label: 'Ręczna realizacja' },
        { value: 'DRIVING_HOUR_BALANCE', label: 'Saldo godzin jazdy' },
        { value: 'SCHEDULED_APPOINTMENT', label: 'Umówiony termin' },
        { value: 'RENTAL_RESERVATION', label: 'Rezerwacja wypożyczenia' },
        { value: 'DOCUMENT_SERVICE', label: 'Obsługa dokumentu' },
        { value: 'NONE', label: 'Bez realizacji' },
    ];

const getOptionLabel = <TValue extends string>(
    options: ServiceOption<TValue>[],
    value: TValue,
): string => options.find((option) => option.value === value)?.label ?? value;

export const getSchoolServiceTypeLabel = (type: SchoolServiceType): string =>
    getOptionLabel(SCHOOL_SERVICE_TYPE_OPTIONS, type);

export const getSchoolServiceFulfillmentLabel = (
    type: SchoolServiceFulfillmentType,
): string => getOptionLabel(SCHOOL_SERVICE_FULFILLMENT_OPTIONS, type);
