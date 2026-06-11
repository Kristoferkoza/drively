import {
    BadgeCheck,
    Banknote,
    Clock3,
    FileCheck2,
    GraduationCap,
    MapPinned,
    ShieldCheck,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

export interface CareerGuideSummaryCard {
    title: string;
    description: string;
    icon: LucideIcon;
    color: BgIconColor;
}

export interface CareerPath {
    category: string;
    title: string;
    description: string;
    examples: string[];
    href: string;
    color: BgIconColor;
}

export interface CareerQualification {
    title: string;
    description: string;
    icon: LucideIcon;
}

export interface CareerComparisonRow {
    path: string;
    requirements: string;
    entryCost: string;
    timeline: string;
    workType: string;
    strengths: string;
}

export const createCareerMaterialHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.educationalMaterials.format(),
        new URLSearchParams(params),
    );

export const createCareerJobOfferHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.jobOffers.format(),
        new URLSearchParams(params),
    );

export const careerGuideSummaryCards: CareerGuideSummaryCard[] = [
    {
        title: 'Zacznij od celu',
        description:
            'Wybierz typ pracy, a potem sprawdź brakujące kategorie, kwalifikacje, badania i dokumenty.',
        icon: GraduationCap,
        color: 'green',
    },
    {
        title: 'Porównaj wejście',
        description:
            'Ścieżki różnią się kosztem, czasem wejścia, odpowiedzialnością i typowym rytmem pracy.',
        icon: Banknote,
        color: 'yellow',
    },
    {
        title: 'Sprawdź rynek',
        description:
            'Oferty w Strefie kierowcy pomagają zobaczyć, które wymagania powtarzają się u pracodawców.',
        icon: MapPinned,
        color: 'blue',
    },
];

export const careerPaths: CareerPath[] = [
    {
        category: 'B',
        title: 'Dostawy miejskie i kurierka',
        description:
            'Najkrótsza ścieżka wejścia w zawodową jazdę: dostawy lokalne, auta dostawcze i praca zmianowa.',
        examples: ['Kurier', 'Dostawca', 'Przedstawiciel mobilny'],
        href: createCareerJobOfferHref({ typPracy: 'DELIVERY_DRIVER' }),
        color: 'blue',
    },
    {
        category: 'C',
        title: 'Dystrybucja regionalna',
        description:
            'Przejście do pojazdów ciężarowych, tras lokalnych i regionalnych oraz pracy z dokumentami przewozowymi.',
        examples: ['Dystrybucja', 'Zaopatrzenie', 'Transport regionalny'],
        href: createCareerJobOfferHref({ typPracy: 'DRIVER_CATEGORY_C' }),
        color: 'green',
    },
    {
        category: 'C+E',
        title: 'Transport ciężki i międzynarodowy',
        description:
            'Najbardziej rozbudowana ścieżka zawodowa: zestawy, trasy międzynarodowe, tachograf i planowanie odpoczynku.',
        examples: ['Zestawy', 'Transport UE', 'Spedycja kontraktowa'],
        href: createCareerJobOfferHref({ typPracy: 'DRIVER_CATEGORY_CE' }),
        color: 'purple',
    },
    {
        category: 'D',
        title: 'Przewóz osób',
        description:
            'Autobusy miejskie, linie regularne i przewozy specjalne z naciskiem na bezpieczeństwo pasażerów.',
        examples: ['Komunikacja miejska', 'Linie lokalne', 'Przewozy szkolne'],
        href: createCareerJobOfferHref({ typPracy: 'BUS_DRIVER' }),
        color: 'yellow',
    },
    {
        category: 'T',
        title: 'Rolnictwo i prace specjalistyczne',
        description:
            'Ścieżka dla osób, które łączą uprawnienia z pracą sezonową, techniczną albo gospodarczą.',
        examples: ['Rolnictwo', 'Prace sezonowe', 'Obsługa sprzętu'],
        href: createCareerMaterialHref({ tag: 'kwalifikacje' }),
        color: 'gray',
    },
];

export const careerQualifications: CareerQualification[] = [
    {
        title: 'Kod 95',
        description:
            'Potwierdzenie kwalifikacji zawodowej wymagane w wielu pracach w transporcie drogowym.',
        icon: BadgeCheck,
    },
    {
        title: 'Karta kierowcy',
        description:
            'Dokument potrzebny do rejestrowania czasu pracy w tachografie cyfrowym.',
        icon: FileCheck2,
    },
    {
        title: 'Badania lekarskie i psychologiczne',
        description:
            'Częsty warunek rozpoczęcia pracy, szczególnie przy przewozie rzeczy i osób.',
        icon: ShieldCheck,
    },
    {
        title: 'Szkolenie okresowe',
        description:
            'Regularne odświeżenie kwalifikacji, które pomaga utrzymać uprawnienia zawodowe.',
        icon: Clock3,
    },
];

export const careerComparisonRows: CareerComparisonRow[] = [
    {
        path: 'Kat. B',
        requirements:
            'Prawo jazdy B, dobra organizacja dnia, znajomość miasta.',
        entryCost: 'Niski',
        timeline: 'Najszybszy start po zdobyciu prawa jazdy.',
        workType: 'Dostawy, kurierka, trasy lokalne.',
        strengths: 'Dużo ofert wejściowych i elastyczne grafiki.',
    },
    {
        path: 'Kat. C',
        requirements: 'Kategoria C, badania i zwykle kwalifikacja zawodowa.',
        entryCost: 'Średni',
        timeline: 'Wymaga dodatkowego kursu i dokumentów.',
        workType: 'Dystrybucja, zaopatrzenie, transport regionalny.',
        strengths: 'Stabilniejsze trasy i większa specjalizacja.',
    },
    {
        path: 'Kat. C+E',
        requirements:
            'Kategoria C+E, kwalifikacje, karta kierowcy i praca z tachografem.',
        entryCost: 'Wysoki',
        timeline: 'Najdłuższe wejście, ale największy zakres ofert.',
        workType: 'Zestawy, transport ciężki i międzynarodowy.',
        strengths: 'Najszersza ścieżka rozwoju w transporcie.',
    },
    {
        path: 'Kat. D',
        requirements:
            'Kategoria D, kwalifikacje, badania i odpowiedzialność za pasażerów.',
        entryCost: 'Wysoki',
        timeline:
            'Dodatkowy kurs i formalności podobne do transportu zawodowego.',
        workType: 'Autobusy miejskie, linie lokalne, przewozy specjalne.',
        strengths: 'Czytelne standardy pracy i stabilne zapotrzebowanie.',
    },
];

export const careerGuideJobFilterHrefs = {
    allOffers: driverZoneRoutes.jobOffers.format(),
    qualifications: createCareerMaterialHref({ tag: 'kwalifikacje' }),
    internationalOffers: createCareerJobOfferHref({
        trybPracy: 'INTERNATIONAL',
    }),
};

export const careerGuidePostQueries = {
    careerMaterials: {
        kind: 'EDUCATIONAL_MATERIAL',
        tag: 'kariera',
        sort: 'FEATURED',
        limit: 3,
        offset: 0,
    },
    professionalJobOffers: {
        kind: 'JOB_OFFER',
        jobWorkMode: 'INTERNATIONAL',
        sort: 'FEATURED',
        limit: 3,
        offset: 0,
    },
    entryJobOffers: {
        kind: 'JOB_OFFER',
        jobExperienceLevel: 'NO_EXPERIENCE',
        sort: 'FEATURED',
        limit: 3,
        offset: 0,
    },
} as const;
