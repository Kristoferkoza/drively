import type { SelectOption } from '@/components/select';

export const JOB_OFFER_TYPE_OPTIONS: SelectOption[] = [
    { value: 'DRIVER_CATEGORY_B', label: 'Kierowca kat. B' },
    { value: 'DELIVERY_DRIVER', label: 'Dostawca' },
    { value: 'COURIER', label: 'Kurier' },
    { value: 'VAN_DRIVER', label: 'Kierowca busa' },
    { value: 'DRIVER_CATEGORY_C', label: 'Kierowca kat. C' },
    { value: 'DRIVER_CATEGORY_CE', label: 'Kierowca C+E' },
    { value: 'BUS_DRIVER', label: 'Kierowca autobusu' },
    { value: 'INTERNATIONAL_TRANSPORT', label: 'Transport międzynarodowy' },
    { value: 'LOCAL_TRANSPORT', label: 'Transport lokalny' },
    { value: 'SEASONAL_WORK', label: 'Praca sezonowa' },
    { value: 'INTERNSHIP', label: 'Staż/praktyka' },
];

export const JOB_WORK_MODE_OPTIONS: SelectOption[] = [
    { value: 'LOCAL', label: 'Lokalna' },
    { value: 'NATIONAL', label: 'Krajowa' },
    { value: 'INTERNATIONAL', label: 'Międzynarodowa' },
    { value: 'MIXED', label: 'Mieszana' },
];

export const JOB_CONTRACT_TYPE_OPTIONS: SelectOption[] = [
    { value: 'EMPLOYMENT_CONTRACT', label: 'Umowa o pracę' },
    { value: 'B2B', label: 'B2B' },
    { value: 'MANDATE_CONTRACT', label: 'Umowa zlecenie' },
    { value: 'TEMPORARY_CONTRACT', label: 'Umowa tymczasowa' },
];

export const JOB_EXPERIENCE_LEVEL_OPTIONS: SelectOption[] = [
    { value: 'NO_EXPERIENCE', label: 'Bez doświadczenia' },
    { value: 'EXPERIENCE_WELCOME', label: 'Doświadczenie mile widziane' },
    { value: 'EXPERIENCE_REQUIRED', label: 'Wymagane doświadczenie' },
    {
        value: 'PROFESSIONAL_EXPERIENCE',
        label: 'Doświadczenie w transporcie zawodowym',
    },
];
