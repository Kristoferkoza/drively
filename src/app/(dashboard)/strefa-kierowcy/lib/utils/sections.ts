import {
    BadgeCheck,
    BriefcaseBusiness,
    Calculator,
    CarFront,
    ClipboardCheck,
    FileText,
    GraduationCap,
    MapPinned,
    Route,
    Sparkles,
} from 'lucide-react';

import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePostKind } from '../schemas';
import type {
    DriverZoneSectionDefinition,
    DriverZoneTopicDefinition,
} from './definitions';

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

const DRIVER_ZONE_LEARNER_JOURNEY_TOPIC: DriverZoneTopicDefinition = {
    id: 'learner-journey',
    title: 'Droga do prawa jazdy',
    description:
        'Jeden plan od wyboru kategorii, przez PKK i szkołę, po teorię, jazdy, egzamin oraz pierwsze kroki po zdaniu.',
    icon: MapPinned,
    color: 'green',
    href: driverZoneRoutes.learnerJourney.format(),
    actionLabel: 'Zobacz plan krok po kroku',
};

const DRIVER_ZONE_FOR_ME_TOPIC: DriverZoneTopicDefinition = {
    id: 'for-me',
    title: 'Dla mnie',
    description:
        'Osobisty skrót do materiałów, aktualności i ofert pracy dobranych do Twojego miasta, kategorii oraz etapu kursu.',
    icon: Sparkles,
    color: 'green',
    href: driverZoneRoutes.forMe.format(),
    actionLabel: 'Zobacz rekomendacje',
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
    DRIVER_ZONE_LEARNER_JOURNEY_TOPIC,
    DRIVER_ZONE_FOR_ME_TOPIC,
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
