import type { SelectOption } from '@/components/select';

export const DRIVER_ZONE_MATERIAL_TYPE_OPTIONS: SelectOption[] = [
    { value: 'VIDEO', label: 'Wideo' },
    { value: 'PDF', label: 'PDF' },
    { value: 'ARTICLE', label: 'Artykuł' },
    { value: 'ONLINE_COURSE', label: 'Kurs online' },
    { value: 'CHECKLIST', label: 'Checklista' },
    { value: 'EBOOK', label: 'E-book' },
    { value: 'EXAM_ROUTE', label: 'Trasa egzaminacyjna' },
    { value: 'EXERCISES', label: 'Ćwiczenia' },
];

export const DRIVER_ZONE_LEARNING_CATEGORY_OPTIONS: SelectOption[] = [
    { value: 'THEORY', label: 'Teoria' },
    { value: 'MANEUVERING_AREA', label: 'Plac manewrowy' },
    { value: 'PARKING', label: 'Parkowanie' },
    { value: 'INTERSECTIONS', label: 'Skrzyżowania' },
    { value: 'ROUNDABOUTS', label: 'Ronda' },
    { value: 'CITY_DRIVING', label: 'Jazda po mieście' },
    { value: 'FIRST_AID', label: 'Pierwsza pomoc' },
    { value: 'ROAD_SIGNS', label: 'Znaki drogowe' },
    { value: 'EXAM_STRESS', label: 'Stres przed egzaminem' },
    { value: 'PRACTICAL_EXAM', label: 'Egzamin praktyczny' },
    { value: 'THEORY_EXAM', label: 'Egzamin teoretyczny' },
];

export const DRIVER_ZONE_COURSE_STAGE_OPTIONS: SelectOption[] = [
    { value: 'BEFORE_COURSE', label: 'Przed kursem' },
    { value: 'THEORY_IN_PROGRESS', label: 'W trakcie teorii' },
    { value: 'FIRST_DRIVES', label: 'Pierwsze jazdy' },
    { value: 'BEFORE_INTERNAL_EXAM', label: 'Przed egzaminem wewnętrznym' },
    { value: 'BEFORE_STATE_EXAM', label: 'Przed egzaminem państwowym' },
    { value: 'AFTER_FAILED_EXAM', label: 'Po niezdanym egzaminie' },
    { value: 'AFTER_PASSED_EXAM', label: 'Po zdanym egzaminie' },
];

export const DRIVER_ZONE_MATERIAL_PRICE_TYPE_OPTIONS: SelectOption[] = [
    { value: 'FREE', label: 'Darmowy' },
    { value: 'PAID', label: 'Płatny' },
    { value: 'FREEMIUM', label: 'Freemium' },
];

export const DRIVER_ZONE_MATERIAL_DIFFICULTY_LEVEL_OPTIONS: SelectOption[] = [
    { value: 'BASIC', label: 'Podstawowy' },
    { value: 'INTERMEDIATE', label: 'Średniozaawansowany' },
    { value: 'ADVANCED', label: 'Zaawansowany' },
];

export const DRIVER_ZONE_COMMERCIAL_LABEL_OPTIONS: SelectOption[] = [
    { value: 'PARTNER_MATERIAL', label: 'Materiał partnera' },
    { value: 'EXTERNAL_OFFER', label: 'Oferta zewnętrzna' },
    { value: 'PROMOTED', label: 'Promowane' },
];
