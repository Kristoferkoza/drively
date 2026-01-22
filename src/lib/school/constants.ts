// src/lib/school/constants.ts
import { safeGet } from '@/utils/safeGet';

import type {
    DrivingSchool,
    DrivingSchoolDetails,
    DrivingSchools,
} from './schemas';

// -----------------------------
// Base schools (list view)
// -----------------------------

export const schoolWarsaw: DrivingSchool = {
    uuid: 'c6c2b5e7-2b0f-4d63-8a49-60c7f5be9f11',
    name: 'AutoSzkoła Centrum',
    address: 'ul. Marszałkowska 12',
    city: 'Warszawa',
    categories: ['B', 'A', 'B+E'],
    imageUrl:
        'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=1200&auto=format&fit=crop&q=80',
    rating: 4.7,
    passRate: 82,
    courses: [
        {
            uuid: 'c4d4d7b8-4c70-4c3a-8d24-6f3f6c3a2c10',
            category: 'B',
            basePrice: 3290,
            theoryHours: 30,
            practiceHours: 30,
            extras: [
                {
                    uuid: '9c3a68cc-b4b4-4bd3-8a58-ec5e2f02a1a1',
                    name: 'E-learning + testy',
                    description:
                        'Dostęp do platformy z testami i wykładami online.',
                    price: 149,
                },
                {
                    uuid: 'f2e0c2f0-5b3d-4dd9-9f3a-ec2b719b0a55',
                    name: 'Jazda trasami egzaminacyjnymi',
                    description:
                        'Dodatkowa lekcja na najczęstszych trasach WORD.',
                    price: 160,
                },
            ],
            installmentAvailable: true,
            installmentMonths: 6,
        },
        {
            uuid: 'b5cdd2de-3bfe-4d9c-9bff-8cfd8a5a8a01',
            category: 'A',
            basePrice: 3490,
            theoryHours: 30,
            practiceHours: 20,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 6,
        },
        {
            uuid: '2f6b8d2b-0f0b-4b5f-8f1d-1c0c8e5c7c22',
            category: 'B+E',
            basePrice: 1890,
            theoryHours: 0,
            practiceHours: 15,
            extras: [],
            installmentAvailable: false,
        },
    ],
};

export const schoolKrakow: DrivingSchool = {
    uuid: 'a1c3d8f2-6c62-4f2f-8c20-22b68ab8b8d2',
    name: 'MotoStart',
    address: 'ul. Karmelicka 8',
    city: 'Kraków',
    categories: ['A1', 'A2', 'A', 'B'],
    imageUrl:
        'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=1200&auto=format&fit=crop&q=80',
    rating: 4.6,
    passRate: 79,
    courses: [
        {
            uuid: 'c0d1e2f3-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
            category: 'A1',
            basePrice: 2790,
            theoryHours: 30,
            practiceHours: 20,
            extras: [
                {
                    uuid: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
                    name: 'Trening awaryjny',
                    description:
                        'Hamowanie awaryjne + slalom na wyższych prędkościach.',
                    price: 200,
                },
            ],
            installmentAvailable: true,
            installmentMonths: 4,
        },
        {
            uuid: 'd1e2f3a4-b5c6-4d7e-8f90-1a2b3c4d5e6f',
            category: 'A2',
            basePrice: 2990,
            theoryHours: 30,
            practiceHours: 20,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 4,
        },
        {
            uuid: 'e2f3a4b5-c6d7-4e8f-9012-3a4b5c6d7e8f',
            category: 'A',
            basePrice: 3390,
            theoryHours: 30,
            practiceHours: 20,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 6,
        },
        {
            uuid: 'f3a4b5c6-d7e8-4f90-1234-5c6d7e8f9012',
            category: 'B',
            basePrice: 3190,
            theoryHours: 30,
            practiceHours: 30,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 6,
        },
    ],
};

export const schoolGdansk: DrivingSchool = {
    uuid: '7e53f7e1-9c2a-4b1b-8d46-99b7ff4d31af',
    name: 'ProTruck Akademia',
    address: 'ul. Grunwaldzka 211',
    city: 'Gdańsk',
    categories: ['C', 'C1', 'C+E', 'C1+E'],
    imageUrl:
        'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=1200&auto=format&fit=crop&q=80',
    rating: 4.5,
    passRate: 75,
    courses: [
        {
            uuid: '4e5f6071-8293-4c0d-1e2f-3a4b5c6d7e8f',
            category: 'C',
            basePrice: 4990,
            theoryHours: 20,
            practiceHours: 30,
            extras: [
                {
                    uuid: '5f607182-9394-4d1e-2f3a-4b5c6d7e8f90',
                    name: 'Symulator manewrów',
                    description: '2h symulatora manewrów + omówienie błędów.',
                    price: 250,
                },
            ],
            installmentAvailable: true,
            installmentMonths: 8,
        },
        {
            uuid: '60718293-9495-4e2f-3a4b-5c6d7e8f9012',
            category: 'C1',
            basePrice: 4190,
            theoryHours: 20,
            practiceHours: 25,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 6,
        },
        {
            uuid: '71829394-a5b6-4f3a-4b5c-6d7e8f901234',
            category: 'C+E',
            basePrice: 5890,
            theoryHours: 10,
            practiceHours: 25,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 10,
        },
        {
            uuid: '829394a5-b6c7-403b-8c9d-0e1f2a3b4c5d',
            category: 'C1+E',
            basePrice: 5290,
            theoryHours: 10,
            practiceHours: 25,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 10,
        },
    ],
};

export const schoolWroclaw: DrivingSchool = {
    uuid: '3b2b95d6-30c9-4b23-8e5b-2a6c9b3d7e10',
    name: 'BusMaster',
    address: 'ul. Legnicka 60',
    city: 'Wrocław',
    categories: ['D', 'D1', 'D+E', 'D1+E', 'B'],
    imageUrl:
        'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=1200&auto=format&fit=crop&q=80',
    rating: 4.4,
    passRate: 72,
    courses: [
        {
            uuid: '12345678-90ab-4bcd-8e1f-2a3b4c5d6e7f',
            category: 'D',
            basePrice: 6490,
            theoryHours: 20,
            practiceHours: 40,
            extras: [
                {
                    uuid: '23456789-0abc-4cde-9f01-2a3b4c5d6e7f',
                    name: 'Jazda nocna',
                    description:
                        '2h jazdy po zmroku - światła, widoczność, sytuacje trudne.',
                    price: 240,
                },
            ],
            installmentAvailable: true,
            installmentMonths: 10,
        },
        {
            uuid: '34567890-abcd-4def-8a12-3b4c5d6e7f90',
            category: 'D1',
            basePrice: 5490,
            theoryHours: 20,
            practiceHours: 35,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 8,
        },
        {
            uuid: '4567890a-bcde-4f01-8a23-4c5d6e7f9012',
            category: 'D+E',
            basePrice: 3990,
            theoryHours: 10,
            practiceHours: 20,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 6,
        },
        {
            uuid: '567890ab-cdef-4012-8a34-5d6e7f901234',
            category: 'D1+E',
            basePrice: 3790,
            theoryHours: 10,
            practiceHours: 20,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 6,
        },
        {
            uuid: '67890abc-def0-4123-8a45-6e7f90123456',
            category: 'B',
            basePrice: 3090,
            theoryHours: 30,
            practiceHours: 30,
            extras: [],
            installmentAvailable: true,
            installmentMonths: 6,
        },
    ],
};

export const exampleSchools: DrivingSchools = {
    items: [schoolWarsaw, schoolKrakow, schoolGdansk, schoolWroclaw],
    totalCount: 4,
};

// -----------------------------
// Details for each school
// -----------------------------

export const schoolWarsawDetails: DrivingSchoolDetails = {
    ...schoolWarsaw,
    description:
        'Szkoła w centrum Warszawy, nowoczesna flota i elastyczne godziny jazd. Specjalizujemy się w przygotowaniu do egzaminu w WORD Odlewnicza.',
    phone: '+48 22 123 45 67',
    email: 'kontakt@autoszkolacentrum.pl',
    openingHours: 'Pn-Pt 08:00-20:00\nSob 09:00-14:00\nNd: zamknięte',
    website: 'https://autoszkolacentrum.pl',
    reviewCount: 3,
    refundPolicy:
        'Zwrot za niewykorzystane godziny jazd możliwy do 14 dni od zakupu pakietu (proporcjonalnie do wykorzystanych zajęć).',
    instructors: [
        {
            uuid: '5b0fb7d9-3a7e-4d2c-8d7b-3f2d1d0e9a61',
            name: 'Marek Kowalski',
            avatarUrl:
                'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80',
            rating: 4.8,
            reviewCount: 214,
            experience: 12,
            categories: ['B', 'B+E'],
            description:
                'Spokojny styl nauczania, mocny nacisk na manewry i jazdę egzaminacyjną.',
        },
        {
            uuid: 'd26f3f56-4f8c-4b1d-8a46-0e08c9d3f3ff',
            name: 'Anna Nowak',
            avatarUrl:
                'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80',
            rating: 4.7,
            reviewCount: 167,
            experience: 9,
            categories: ['A', 'B'],
            description:
                'Świetna z osobami, które stresują się jazdą - buduje pewność krok po kroku.',
        },
    ],
    vehicles: [
        {
            uuid: 'fe3dbd22-5f06-4e5b-8d12-8cbe2b6a7f5d',
            brand: 'Toyota',
            model: 'Yaris',
            year: 2022,
            category: 'B',
            imageUrl:
                'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=1200&auto=format&fit=crop&q=80',
        },
        {
            uuid: '4d9aab6e-2b62-4b8e-8a1e-1b3c2d4e5f60',
            brand: 'Kawasaki',
            model: 'Z650',
            year: 2021,
            category: 'A',
            imageUrl:
                'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=1200&auto=format&fit=crop&q=80',
        },
    ],
    reviews: [
        {
            uuid: 'd9b4f0c1-2b8f-4e3f-9d0a-0a1b2c3d4e5f',
            authorName: 'Kasia',
            authorAvatarUrl: undefined,
            rating: 5,
            comment:
                'Bardzo dobre przygotowanie do egzaminu, konkretne wskazówki i świetna atmosfera.',
            date: new Date('2026-01-12T18:40:00Z'),
            category: 'B',
        },
        {
            uuid: 'a0c9f1d2-3e4f-4a5b-9c0d-1e2f3a4b5c6d',
            authorName: 'Michał',
            authorAvatarUrl: undefined,
            rating: 4,
            comment:
                'Dużo jazd po trasach egzaminacyjnych, instruktor cierpliwy. Polecam.',
            date: new Date('2026-01-05T09:15:00Z'),
            category: 'B',
        },
        {
            uuid: 'b1d2e3f4-5678-4a9b-8c7d-6e5f4a3b2c1d',
            authorName: 'Ola',
            authorAvatarUrl: undefined,
            rating: 5,
            comment:
                'Motocyklowe zajęcia super - technika i bezpieczeństwo na 1 miejscu.',
            date: new Date('2025-12-20T12:10:00Z'),
            category: 'A',
        },
    ],
};

export const schoolKrakowDetails: DrivingSchoolDetails = {
    ...schoolKrakow,
    description:
        'Szkoła nastawiona na kategorie motocyklowe. Plac manewrowy + trening hamowania awaryjnego.',
    phone: '+48 12 222 33 44',
    email: 'biuro@motostart.pl',
    openingHours: 'Pn-Pt 10:00-20:00\nSob 10:00-15:00\nNd: zamknięte',
    website: 'https://motostart.pl',
    reviewCount: 3,
    refundPolicy:
        'Możliwość zmiany terminu zajęć do 24h przed. Zwrot niewykorzystanych godzin zgodnie z regulaminem (proporcjonalnie).',
    instructors: [
        {
            uuid: '9f1a2b3c-4d5e-4f6a-8b7c-1d2e3f4a5b6c',
            name: 'Paweł Zieliński',
            avatarUrl:
                'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop&q=80',
            rating: 4.9,
            reviewCount: 301,
            experience: 14,
            categories: ['A1', 'A2', 'A'],
            description:
                'Instruktor motocyklowy, duży nacisk na płynność i prawidłową pozycję.',
        },
        {
            uuid: '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
            name: 'Ewa Krawczyk',
            avatarUrl:
                'https://images.unsplash.com/photo-1548142813-c348350df52b?w=400&auto=format&fit=crop&q=80',
            rating: 4.6,
            reviewCount: 142,
            experience: 8,
            categories: ['B'],
            description:
                'Cierpliwe podejście, dobre przygotowanie do jazdy w mieście i parkowania.',
        },
    ],
    vehicles: [
        {
            uuid: '0f1e2d3c-4b5a-4c6d-8e9f-1a2b3c4d5e6f',
            brand: 'Honda',
            model: 'CB125R',
            year: 2023,
            category: 'A1',
            imageUrl:
                'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=1200&auto=format&fit=crop&q=80',
        },
        {
            uuid: 'aa2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
            brand: 'Yamaha',
            model: 'MT-07',
            year: 2022,
            category: 'A',
            imageUrl:
                'https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?w=1200&auto=format&fit=crop&q=80',
        },
        {
            uuid: 'bb3c4d5e-6f70-4a1b-8c2d-3e4f5a6b7c8d',
            brand: 'Hyundai',
            model: 'i20',
            year: 2021,
            category: 'B',
            imageUrl:
                'https://images.unsplash.com/photo-1605559424843-9e8b2d0c9466?w=1200&auto=format&fit=crop&q=80',
        },
    ],
    reviews: [
        {
            uuid: '6d7e8f90-1234-4a5b-8c9d-0e1f2a3b4c5d',
            authorName: 'Bartek',
            authorAvatarUrl: undefined,
            rating: 5,
            comment: 'A2 zdane za pierwszym! Świetne przygotowanie na placu.',
            date: new Date('2026-01-10T14:05:00Z'),
            category: 'A2',
        },
        {
            uuid: '7e8f9012-3456-4b7c-9d0e-1f2a3b4c5d6e',
            authorName: 'Natalia',
            authorAvatarUrl: undefined,
            rating: 4,
            comment:
                'Fajne motocykle i konkretne wskazówki, czasem ciężko o terminy.',
            date: new Date('2025-12-28T19:20:00Z'),
            category: 'A',
        },
        {
            uuid: '8f901234-5678-4c9d-0e1f-2a3b4c5d6e7f',
            authorName: 'Łukasz',
            authorAvatarUrl: undefined,
            rating: 5,
            comment: 'Dobra organizacja i świetna atmosfera na zajęciach.',
            date: new Date('2025-12-15T08:30:00Z'),
            category: 'B',
        },
    ],
};

export const schoolGdanskDetails: DrivingSchoolDetails = {
    ...schoolGdansk,
    description:
        'Kursy zawodowe dla kierowców: C, C1 oraz z przyczepami. Symulator manewrów + jazdy po strefach przemysłowych.',
    phone: '+48 58 555 66 77',
    email: 'kontakt@protruck.pl',
    openingHours: 'Pn-Pt 07:00-19:00\nSob 08:00-13:00\nNd: zamknięte',
    website: 'https://protruck.pl',
    reviewCount: 3,
    refundPolicy:
        'Zwrot za niewykorzystaną część kursu po potrąceniu kosztów zrealizowanych zajęć (zgodnie z umową).',
    instructors: [
        {
            uuid: '0a9b8c7d-6e5f-4a3b-8c2d-1e0f9a8b7c6d',
            name: 'Tomasz Lis',
            avatarUrl:
                'https://images.unsplash.com/photo-1552374196-c4e7ffc6e126?w=400&auto=format&fit=crop&q=80',
            rating: 4.6,
            reviewCount: 98,
            experience: 11,
            categories: ['C', 'C+E'],
            description:
                'Praktyczne podejście, dużo manewrów i pracy z naczepą.',
        },
        {
            uuid: '1b2c3d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d',
            name: 'Piotr Malinowski',
            avatarUrl:
                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80',
            rating: 4.5,
            reviewCount: 76,
            experience: 10,
            categories: ['C1', 'C1+E'],
            description:
                'Świetny w tłumaczeniu technicznych aspektów prowadzenia i manewrów.',
        },
    ],
    vehicles: [
        {
            uuid: '2c3d4e5f-6071-4a8b-9c0d-1e2f3a4b5c6d',
            brand: 'MAN',
            model: 'TGL 7.5',
            year: 2020,
            category: 'C1',
            imageUrl:
                'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&auto=format&fit=crop&q=80',
        },
        {
            uuid: '3d4e5f60-7182-4b9c-0d1e-2f3a4b5c6d7e',
            brand: 'DAF',
            model: 'XF + naczepa',
            year: 2019,
            category: 'C+E',
            imageUrl:
                'https://images.unsplash.com/photo-1520569499329-1b1bb74c1be9?w=1200&auto=format&fit=crop&q=80',
        },
    ],
    reviews: [
        {
            uuid: '9394a5b6-c7d8-4a1b-9c2d-3e4f5a6b7c8d',
            authorName: 'Krzysztof',
            authorAvatarUrl: undefined,
            rating: 5,
            comment:
                'C+E zdane, instruktor mega konkretny. Dużo ćwiczeń z naczepą.',
            date: new Date('2026-01-08T07:50:00Z'),
            category: 'C+E',
        },
        {
            uuid: 'a5b6c7d8-e9f0-4b2c-8d3e-4f5a6b7c8d9e',
            authorName: 'Daniel',
            authorAvatarUrl: undefined,
            rating: 4,
            comment:
                'Dobry plac i podejście, przydałoby się więcej terminów popołudniami.',
            date: new Date('2025-12-22T16:30:00Z'),
            category: 'C',
        },
        {
            uuid: 'b6c7d8e9-f012-4c3d-9e4f-5a6b7c8d9e0f',
            authorName: 'Artur',
            authorAvatarUrl: undefined,
            rating: 5,
            comment: 'C1 bardzo sprawnie, super przygotowanie do manewrów.',
            date: new Date('2025-12-10T11:05:00Z'),
            category: 'C1',
        },
    ],
};

export const schoolWroclawDetails: DrivingSchoolDetails = {
    ...schoolWroclaw,
    description:
        'Kursy autobusowe D/D1 i z przyczepami. Mocny nacisk na jazdę w mieście i pracę z gabarytem.',
    phone: '+48 71 888 99 00',
    email: 'info@busmaster.pl',
    openingHours: 'Pn-Pt 08:00-18:00\nSob 09:00-12:00\nNd: zamknięte',
    website: 'https://busmaster.pl',
    reviewCount: 3,
    refundPolicy:
        'Rezygnacja możliwa w trakcie trwania kursu - rozliczenie wg wykonanych zajęć.',
    instructors: [
        {
            uuid: 'c7d8e9f0-1234-4d5e-8f90-1a2b3c4d5e6f',
            name: 'Andrzej Wójcik',
            avatarUrl:
                'https://images.unsplash.com/photo-1525134479668-1bee5c7c6845?w=400&auto=format&fit=crop&q=80',
            rating: 4.4,
            reviewCount: 64,
            experience: 13,
            categories: ['D', 'D+E'],
            description:
                'Doświadczony instruktor autobusowy, świetnie tłumaczy łuki i ocenę gabarytu.',
        },
        {
            uuid: 'd8e9f012-3456-4e7f-9012-3a4b5c6d7e8f',
            name: 'Karolina Szymańska',
            avatarUrl:
                'https://images.unsplash.com/photo-1524503033411-f1ce573dbe1c?w=400&auto=format&fit=crop&q=80',
            rating: 4.6,
            reviewCount: 91,
            experience: 7,
            categories: ['D1', 'D1+E', 'B'],
            description:
                'Bardzo dobra organizacja zajęć i praca nad pewnością w ruchu miejskim.',
        },
    ],
    vehicles: [
        {
            uuid: 'e9f01234-5678-4f90-1234-5c6d7e8f9012',
            brand: 'Mercedes-Benz',
            model: 'Citaro',
            year: 2018,
            category: 'D',
            imageUrl:
                'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=1200&auto=format&fit=crop&q=80',
        },
        {
            uuid: 'f0123456-7890-4a1b-8c2d-3e4f5a6b7c8d',
            brand: 'Iveco',
            model: 'Daily (minibus)',
            year: 2020,
            category: 'D1',
            imageUrl:
                'https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?w=1200&auto=format&fit=crop&q=80',
        },
    ],
    reviews: [
        {
            uuid: '7890abcd-ef01-4234-8a56-7f9012345678',
            authorName: 'Monika',
            authorAvatarUrl: undefined,
            rating: 5,
            comment:
                'D zdane! Mega pomocne wskazówki z oceną gabarytu i łuków.',
            date: new Date('2026-01-14T13:25:00Z'),
            category: 'D',
        },
        {
            uuid: '890abcde-f012-4345-8a67-901234567890',
            authorName: 'Rafał',
            authorAvatarUrl: undefined,
            rating: 4,
            comment:
                'D1 bardzo OK, fajny autobus. Trochę mało terminów w weekend.',
            date: new Date('2025-12-29T10:00:00Z'),
            category: 'D1',
        },
        {
            uuid: '90abcdef-0123-4456-8a78-012345678901',
            authorName: 'Patryk',
            authorAvatarUrl: undefined,
            rating: 4,
            comment: 'B dobrze poprowadzone, dużo jazdy w mieście.',
            date: new Date('2025-12-12T17:40:00Z'),
            category: 'B',
        },
    ],
};

const SCHOOL_DETAILS_MAP: Record<string, DrivingSchoolDetails> = {
    [schoolWarsawDetails.uuid]: schoolWarsawDetails,
    [schoolKrakowDetails.uuid]: schoolKrakowDetails,
    [schoolGdanskDetails.uuid]: schoolGdanskDetails,
    [schoolWroclawDetails.uuid]: schoolWroclawDetails,
};

export const getSchoolDetails = (uuid: string): DrivingSchoolDetails | null =>
    safeGet(SCHOOL_DETAILS_MAP, uuid);
