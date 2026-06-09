import {
    BadgeCheck,
    BriefcaseBusiness,
    Calculator,
    CarFront,
    ClipboardCheck,
    FileText,
    GraduationCap,
    Route,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import type { SelectOption } from '@/components/select';
import type { BadgeVariant } from '@/components/ui/badge';

import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePost, DriverZonePostKind } from './schemas';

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

export const getDriverZoneMaterialPriceSummary = (
    post: Pick<
        DriverZonePost,
        'priceType' | 'priceTypeLabel' | 'priceAmount' | 'priceCurrency'
    >,
): string => {
    if (!post.priceType) return '';
    if (post.priceType === 'FREE') return post.priceTypeLabel || 'Darmowy';
    if (post.priceAmount === null) return post.priceTypeLabel || post.priceType;

    return `${post.priceTypeLabel || post.priceType} · ${post.priceAmount.toFixed(2)} ${post.priceCurrency || 'PLN'}`;
};

export interface DriverZoneSectionDefinition {
    kind: DriverZonePostKind;
    title: string;
    description: string;
    detailsDescription: string;
    icon: LucideIcon;
    color: BgIconColor;
    href: string;
    actionLabel: string;
    emptyTitle: string;
    emptyDescription: string;
}

export interface DriverZoneTopicDefinition {
    id: string;
    title: string;
    description: string;
    icon: LucideIcon;
    color: BgIconColor;
    href: string;
    actionLabel: string;
}

export const getDriverZoneKindLabel = (kind: DriverZonePostKind): string => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return 'Materiały edukacyjne';
        case 'LEGAL_UPDATE':
            return 'Aktualności prawne';
        case 'JOB_OFFER':
            return 'Oferty pracy';
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};

export const getDriverZoneKindBadgeVariant = (
    kind: DriverZonePostKind,
): BadgeVariant => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return 'secondary';
        case 'LEGAL_UPDATE':
            return 'pending';
        case 'JOB_OFFER':
            return 'success';
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};

export const getDriverZoneKindIcon = (kind: DriverZonePostKind): LucideIcon => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return GraduationCap;
        case 'LEGAL_UPDATE':
            return FileText;
        case 'JOB_OFFER':
            return BriefcaseBusiness;
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};

export const getDriverZonePostExternalActionLabel = (
    post: DriverZonePost,
): string => {
    switch (post.kind) {
        case 'EDUCATIONAL_MATERIAL':
            return 'Przejdź do materiału';
        case 'LEGAL_UPDATE':
            return 'Zobacz szczegóły';
        case 'JOB_OFFER':
            return 'Zobacz ofertę pracy';
        default: {
            const _exhaustive: never = post.kind;
            return _exhaustive;
        }
    }
};

export const getDriverZonePostDetailsHref = (post: DriverZonePost): string => {
    switch (post.kind) {
        case 'EDUCATIONAL_MATERIAL':
            return driverZoneRoutes.educationalMaterialDetails.format({
                postUuid: post.uuid,
            });
        case 'LEGAL_UPDATE':
            return driverZoneRoutes.legalUpdateDetails.format({
                postUuid: post.uuid,
            });
        case 'JOB_OFFER':
            return driverZoneRoutes.jobOfferDetails.format({
                postUuid: post.uuid,
            });
        default: {
            const _exhaustive: never = post.kind;
            return _exhaustive;
        }
    }
};

const DRIVER_ZONE_EDUCATIONAL_MATERIALS_SECTION: DriverZoneSectionDefinition = {
    kind: 'EDUCATIONAL_MATERIAL',
    title: 'Materiały edukacyjne',
    description:
        'Nagrania, poradniki i dodatkowe materiały od instruktorów oraz twórców związanych z nauką jazdy.',
    detailsDescription:
        'Sprawdzone materiały, nagrania i poradniki, które pomagają utrwalić wiedzę z kursu oraz przygotować się do egzaminu.',
    icon: GraduationCap,
    color: 'purple',
    href: driverZoneRoutes.educationalMaterials.format(),
    actionLabel: 'Przejdź do materiałów',
    emptyTitle: 'Brak opublikowanych materiałów',
    emptyDescription:
        'Po akceptacji przez moderację nowe materiały edukacyjne pojawią się w tej sekcji.',
};

const DRIVER_ZONE_LEGAL_UPDATES_SECTION: DriverZoneSectionDefinition = {
    kind: 'LEGAL_UPDATE',
    title: 'Aktualności prawne',
    description:
        'Redakcyjne komunikaty o zmianach w przepisach, egzaminach i formalnościach dla kandydatów na kierowców.',
    detailsDescription:
        'Komunikaty administracji Drively o zmianach w przepisach, egzaminach, formalnościach i wymaganiach dla kierowców.',
    icon: FileText,
    color: 'blue',
    href: driverZoneRoutes.legalUpdates.format(),
    actionLabel: 'Przejdź do aktualności',
    emptyTitle: 'Brak aktualności prawnych',
    emptyDescription:
        'Nowe komunikaty pojawią się tutaj po publikacji przez administrację Drively.',
};

const DRIVER_ZONE_JOB_OFFERS_SECTION: DriverZoneSectionDefinition = {
    kind: 'JOB_OFFER',
    title: 'Oferty pracy',
    description:
        'Ogłoszenia od firm transportowych, logistycznych i przewozowych dla osób z uprawnieniami kierowcy.',
    detailsDescription:
        'Zweryfikowane ogłoszenia od firm transportowych, logistycznych, kurierskich i przewozowych.',
    icon: BriefcaseBusiness,
    color: 'green',
    href: driverZoneRoutes.jobOffers.format(),
    actionLabel: 'Przejdź do ofert pracy',
    emptyTitle: 'Brak opublikowanych ofert pracy',
    emptyDescription:
        'Po akceptacji przez moderację nowe oferty pracy pojawią się w tej sekcji.',
};

const DRIVER_ZONE_EXAM_TOPIC: DriverZoneTopicDefinition = {
    id: 'exam',
    title: 'Egzamin',
    description:
        'Checklisty, najczęstsze błędy, plan ostatniego tygodnia i materiały do teorii oraz praktyki w jednym miejscu.',
    icon: ClipboardCheck,
    color: 'blue',
    href: driverZoneRoutes.exam.format(),
    actionLabel: 'Przejdź do egzaminu',
};

const DRIVER_ZONE_CAREER_TOPIC: DriverZoneTopicDefinition = {
    id: 'career',
    title: 'Kariera kierowcy',
    description:
        'Ścieżki zawodowe po kategoriach, kwalifikacje dodatkowe i pierwsze kroki w pracy kierowcy.',
    icon: Route,
    color: 'green',
    href: driverZoneRoutes.careerGuide.format(),
    actionLabel: 'Zobacz ścieżki kariery',
};

const DRIVER_ZONE_FORMALITIES_TOPIC: DriverZoneTopicDefinition = {
    id: 'formalities',
    title: 'Formalności',
    description:
        'PKK, dokumenty, zapis do WORD, checklisty i krótki słownik pojęć potrzebnych w kursie oraz po egzaminie.',
    icon: BadgeCheck,
    color: 'blue',
    href: driverZoneRoutes.formalities.format(),
    actionLabel: 'Uporządkuj formalności',
};

const DRIVER_ZONE_AFTER_PASSING_TOPIC: DriverZoneTopicDefinition = {
    id: 'after-passing',
    title: 'Po zdaniu',
    description:
        'Pierwsze samodzielne jazdy, odbiór dokumentu, pierwszy samochód, eksploatacja i bezpieczne nawyki świeżego kierowcy.',
    icon: CarFront,
    color: 'green',
    href: driverZoneRoutes.afterPassing.format(),
    actionLabel: 'Zobacz pierwsze kroki',
};

const DRIVER_ZONE_TOOLS_TOPIC: DriverZoneTopicDefinition = {
    id: 'tools',
    title: 'Narzędzia',
    description:
        'Kalkulatory kosztów, checklista kursanta, symulacja gotowości i generator tematów do instruktora.',
    icon: Calculator,
    color: 'purple',
    href: driverZoneRoutes.tools.format(),
    actionLabel: 'Otwórz narzędzia',
};

export const DRIVER_ZONE_TOPICS: DriverZoneTopicDefinition[] = [
    DRIVER_ZONE_EXAM_TOPIC,
    DRIVER_ZONE_FORMALITIES_TOPIC,
    DRIVER_ZONE_AFTER_PASSING_TOPIC,
    DRIVER_ZONE_CAREER_TOPIC,
    DRIVER_ZONE_TOOLS_TOPIC,
];

export const DRIVER_ZONE_SECTIONS: DriverZoneSectionDefinition[] = [
    DRIVER_ZONE_EDUCATIONAL_MATERIALS_SECTION,
    DRIVER_ZONE_LEGAL_UPDATES_SECTION,
    DRIVER_ZONE_JOB_OFFERS_SECTION,
];

export const getDriverZoneSectionByKind = (
    kind: DriverZonePostKind,
): DriverZoneSectionDefinition => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return DRIVER_ZONE_EDUCATIONAL_MATERIALS_SECTION;
        case 'LEGAL_UPDATE':
            return DRIVER_ZONE_LEGAL_UPDATES_SECTION;
        case 'JOB_OFFER':
            return DRIVER_ZONE_JOB_OFFERS_SECTION;
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};
