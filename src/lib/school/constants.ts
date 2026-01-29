// src/lib/school/constants.ts
import { safeGet } from '@/utils/safeGet';

import {
    drivingSchoolDetailsSchema,
    drivingSchoolSummarySchema,
    drivingSchoolsSchema,
    type DrivingSchoolDetails,
    type DrivingSchoolSummary,
    type DrivingSchools,
} from './schemas';

// -----------------------------
// Base schools (list view)
// -----------------------------

export const schoolWarsaw: DrivingSchoolSummary =
    drivingSchoolSummarySchema.parse({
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
                name: 'Kurs kat. B Standard',
                description:
                    'Zajęcia praktyczne w centrum + trasy egzaminacyjne WORD.',
                variant: 'standard',
                theoryMode: 'classroom',
                schedule: 'flexible',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 30,
                practiceHours: 30,
                basePrice: 3290,
                installments: { available: true, maxMonths: 6 },
                included: {
                    materials: false,
                    testPlatformAccess: false,
                    firstAid: true,
                    internalExamTheory: true,
                    internalExamPractice: true,
                },
                discounts: [],
                extras: [
                    {
                        uuid: '9c3a68cc-b4b4-4bd3-8a58-ec5e2f02a1a1',
                        kind: 'theoryAccess',
                        name: 'E-learning + testy',
                        description:
                            'Dostęp do platformy testowej i wykładów online.',
                        unitPrice: 149,
                        quantity: 1,
                    },
                    {
                        uuid: 'f2e0c2f0-5b3d-4dd9-9f3a-ec2b719b0a55',
                        kind: 'practiceHour',
                        name: 'Jazda trasami egzaminacyjnymi',
                        description:
                            'Dodatkowa jazda po najczęstszych trasach WORD.',
                        unitPrice: 160,
                        quantity: 1,
                    },
                ],
            },
            {
                uuid: 'b5cdd2de-3bfe-4d9c-9bff-8cfd8a5a8a01',
                category: 'A',
                name: 'Kurs kat. A',
                description: 'Szkolenie motocyklowe + technika manewrów.',
                variant: 'standard',
                theoryMode: 'classroom',
                schedule: 'weekday',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 30,
                practiceHours: 20,
                basePrice: 3490,
                installments: { available: true, maxMonths: 6 },
                included: {
                    materials: true,
                    testPlatformAccess: true,
                    firstAid: true,
                    internalExamTheory: true,
                    internalExamPractice: true,
                },
                discounts: [],
                extras: [],
            },
            {
                uuid: '2f6b8d2b-0f0b-4b5f-8f1d-1c0c8e5c7c22',
                category: 'B+E',
                name: 'Kurs kat. B+E',
                description: 'Przyczepa + manewry. Bez wykładów.',
                variant: 'individual',
                theoryMode: 'noClasses',
                schedule: 'flexible',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 0,
                practiceHours: 15,
                basePrice: 1890,
                installments: { available: false },
                included: {
                    materials: false,
                    testPlatformAccess: false,
                    firstAid: false,
                    internalExamTheory: false,
                    internalExamPractice: true,
                },
                discounts: [],
                extras: [],
            },
        ],
    });

export const schoolKrakow: DrivingSchoolSummary =
    drivingSchoolSummarySchema.parse({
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
                name: 'Kurs kat. A1',
                variant: 'standard',
                theoryMode: 'classroom',
                schedule: 'weekend',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 30,
                practiceHours: 20,
                basePrice: 2790,
                installments: { available: true, maxMonths: 4 },
                included: {
                    materials: true,
                    testPlatformAccess: true,
                    firstAid: true,
                    internalExamTheory: true,
                    internalExamPractice: true,
                },
                discounts: [],
                extras: [
                    {
                        uuid: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
                        kind: 'practiceHour',
                        name: 'Trening awaryjny',
                        description:
                            'Hamowanie awaryjne + slalom na wyższych prędkościach.',
                        unitPrice: 200,
                        quantity: 1,
                    },
                ],
            },
            {
                uuid: 'd1e2f3a4-b5c6-4d7e-8f90-1a2b3c4d5e6f',
                category: 'A2',
                name: 'Kurs kat. A2',
                variant: 'standard',
                theoryMode: 'classroom',
                schedule: 'weekend',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 30,
                practiceHours: 20,
                basePrice: 2990,
                installments: { available: true, maxMonths: 4 },
                included: {},
                discounts: [],
                extras: [],
            },
            {
                uuid: 'e2f3a4b5-c6d7-4e8f-9012-3a4b5c6d7e8f',
                category: 'A',
                name: 'Kurs kat. A',
                variant: 'standard',
                theoryMode: 'classroom',
                schedule: 'flexible',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 30,
                practiceHours: 20,
                basePrice: 3390,
                installments: { available: true, maxMonths: 6 },
                included: {},
                discounts: [],
                extras: [],
            },
            {
                uuid: 'f3a4b5c6-d7e8-4f90-1234-5c6d7e8f9012',
                category: 'B',
                name: 'Kurs kat. B Express 14 dni',
                variant: 'express',
                theoryMode: 'hybrid',
                schedule: 'flexible',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 30,
                practiceHours: 30,
                basePrice: 3590,
                installments: { available: true, maxMonths: 6 },
                included: { testPlatformAccess: true },
                discounts: [],
                extras: [],
                targetDurationDays: 14,
            },
        ],
    });

export const schoolGdansk: DrivingSchoolSummary =
    drivingSchoolSummarySchema.parse({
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
                name: 'Kurs kat. C (zawodowy)',
                variant: 'standard',
                theoryMode: 'classroom',
                schedule: 'weekday',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 20,
                practiceHours: 30,
                basePrice: 4990,
                installments: { available: true, maxMonths: 8 },
                included: {
                    internalExamPractice: true,
                    internalExamTheory: true,
                },
                discounts: [],
                extras: [
                    {
                        uuid: '5f607182-9394-4d1e-2f3a-4b5c6d7e8f90',
                        kind: 'other',
                        name: 'Symulator manewrów',
                        description:
                            '2h symulatora manewrów + omówienie błędów.',
                        unitPrice: 250,
                        quantity: 1,
                    },
                ],
            },
            {
                uuid: '60718293-9495-4e2f-3a4b-5c6d7e8f9012',
                category: 'C1',
                name: 'Kurs kat. C1',
                variant: 'standard',
                theoryMode: 'classroom',
                schedule: 'weekday',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 20,
                practiceHours: 25,
                basePrice: 4190,
                installments: { available: true, maxMonths: 6 },
                included: {},
                discounts: [],
                extras: [],
            },
            {
                uuid: '71829394-a5b6-4f3a-4b5c-6d7e8f901234',
                category: 'C+E',
                name: 'Kurs kat. C+E',
                variant: 'individual',
                theoryMode: 'classroom',
                schedule: 'flexible',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 10,
                practiceHours: 25,
                basePrice: 5890,
                installments: { available: true, maxMonths: 10 },
                included: {},
                discounts: [],
                extras: [],
            },
            {
                uuid: '829394a5-b6c7-403b-8c9d-0e1f2a3b4c5d',
                category: 'C1+E',
                name: 'Kurs kat. C1+E',
                variant: 'individual',
                theoryMode: 'classroom',
                schedule: 'flexible',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 10,
                practiceHours: 25,
                basePrice: 5290,
                installments: { available: true, maxMonths: 10 },
                included: {},
                discounts: [],
                extras: [],
            },
        ],
    });

export const schoolWroclaw: DrivingSchoolSummary =
    drivingSchoolSummarySchema.parse({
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
                name: 'Kurs kat. D',
                variant: 'standard',
                theoryMode: 'classroom',
                schedule: 'weekday',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 20,
                practiceHours: 40,
                basePrice: 6490,
                installments: { available: true, maxMonths: 10 },
                included: {},
                discounts: [],
                extras: [
                    {
                        uuid: '23456789-0abc-4cde-9f01-2a3b4c5d6e7f',
                        kind: 'practiceHour',
                        name: 'Jazda nocna',
                        description:
                            '2h jazdy po zmroku - światła, widoczność, sytuacje trudne.',
                        unitPrice: 240,
                        quantity: 1,
                    },
                ],
            },
            {
                uuid: '34567890-abcd-4def-8a12-3b4c5d6e7f90',
                category: 'D1',
                name: 'Kurs kat. D1',
                variant: 'standard',
                theoryMode: 'classroom',
                schedule: 'weekday',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 20,
                practiceHours: 35,
                basePrice: 5490,
                installments: { available: true, maxMonths: 8 },
                included: {},
                discounts: [],
                extras: [],
            },
            {
                uuid: '4567890a-bcde-4f01-8a23-4c5d6e7f9012',
                category: 'D+E',
                name: 'Kurs kat. D+E',
                variant: 'individual',
                theoryMode: 'classroom',
                schedule: 'flexible',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 10,
                practiceHours: 20,
                basePrice: 3990,
                installments: { available: true, maxMonths: 6 },
                included: {},
                discounts: [],
                extras: [],
            },
            {
                uuid: '567890ab-cdef-4012-8a34-5d6e7f901234',
                category: 'D1+E',
                name: 'Kurs kat. D1+E',
                variant: 'individual',
                theoryMode: 'classroom',
                schedule: 'flexible',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 10,
                practiceHours: 20,
                basePrice: 3790,
                installments: { available: true, maxMonths: 6 },
                included: {},
                discounts: [],
                extras: [],
            },
            {
                uuid: '67890abc-def0-4123-8a45-6e7f90123456',
                category: 'B',
                name: 'Kurs kat. B Standard',
                variant: 'standard',
                theoryMode: 'hybrid',
                schedule: 'evening',
                gearbox: 'manual',
                language: 'pl',
                theoryHours: 30,
                practiceHours: 30,
                basePrice: 3090,
                installments: { available: true, maxMonths: 6 },
                included: { testPlatformAccess: true },
                discounts: [],
                extras: [],
            },
        ],
    });

export const exampleSchools: DrivingSchools = drivingSchoolsSchema.parse({
    items: [schoolWarsaw, schoolKrakow, schoolGdansk, schoolWroclaw],
    totalCount: 4,
});

// -----------------------------
// Details for each school
// -----------------------------

export const schoolWarsawDetails: DrivingSchoolDetails =
    drivingSchoolDetailsSchema.parse({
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
                firstName: 'Marek',
                lastName: 'Kowalski',
                avatarUrl:
                    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80',
                description:
                    'Spokojny styl nauczania, mocny nacisk na manewry i jazdę egzaminacyjną.',
                categories: ['B', 'B+E'],
                experienceYears: 12,
                languages: ['pl'],
                contact: { phone: '+48 600 111 222' },
                stats: { ratingAvg: 4.8, reviewCount: 214 },
            },
            {
                uuid: 'd26f3f56-4f8c-4b1d-8a46-0e08c9d3f3ff',
                firstName: 'Anna',
                lastName: 'Nowak',
                avatarUrl:
                    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80',
                description:
                    'Świetna z osobami, które stresują się jazdą - buduje pewność krok po kroku.',
                categories: ['A', 'B'],
                experienceYears: 9,
                languages: ['pl', 'en'],
                stats: { ratingAvg: 4.7, reviewCount: 167 },
            },
        ],
        vehicles: [
            {
                uuid: 'fe3dbd22-5f06-4e5b-8d12-8cbe2b6a7f5d',
                kind: 'car',
                brand: 'Toyota',
                model: 'Yaris',
                year: 2022,
                category: 'B',
                gearbox: 'manual',
                fuelType: 'petrol',
                features: ['rearCamera', 'parkingSensors', 'ac'],
                adaptations: [],
                images: [
                    'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=1200&auto=format&fit=crop&q=80',
                ],
            },
            {
                uuid: '4d9aab6e-2b62-4b8e-8a1e-1b3c2d4e5f60',
                kind: 'motorcycle',
                brand: 'Kawasaki',
                model: 'Z650',
                year: 2021,
                category: 'A',
                fuelType: 'petrol',
                features: [],
                adaptations: [],
                images: [
                    'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=1200&auto=format&fit=crop&q=80',
                ],
            },
        ],
        reviews: [
            {
                uuid: 'd9b4f0c1-2b8f-4e3f-9d0a-0a1b2c3d4e5f',
                authorFirstName: 'Katarzyna',
                authorLastName: 'Nowak',
                rating: 5,
                comment:
                    'Bardzo dobre przygotowanie do egzaminu, konkretne wskazówki i świetna atmosfera.',
                date: '2026-01-12T18:40:00+00:00',
                category: 'B',
            },
            {
                uuid: 'a0c9f1d2-3e4f-4a5b-9c0d-1e2f3a4b5c6d',
                authorFirstName: 'Michał',
                authorLastName: 'Kowalczyk',
                rating: 4,
                comment:
                    'Dużo jazd po trasach egzaminacyjnych, instruktor cierpliwy.',
                date: '2026-01-05T09:15:00+00:00',
                category: 'B',
            },
            {
                uuid: 'b1d2e3f4-5678-4a9b-8c7d-6e5f4a3b2c1d',
                authorFirstName: 'Aleksandra',
                authorLastName: 'Zielińska',
                rating: 5,
                comment:
                    'Motocyklowe zajęcia super - technika i bezpieczeństwo na 1 miejscu.',
                date: '2025-12-20T12:10:00+00:00',
                category: 'A',
            },
        ],
    });

export const schoolKrakowDetails: DrivingSchoolDetails =
    drivingSchoolDetailsSchema.parse({
        ...schoolKrakow,
        description:
            'Szkoła nastawiona na kategorie motocyklowe. Plac manewrowy + trening hamowania awaryjnego.',
        phone: '+48 12 222 33 44',
        email: 'biuro@motostart.pl',
        openingHours: 'Pn-Pt 10:00-20:00\nSob 10:00-15:00\nNd: zamknięte',
        website: 'https://motostart.pl',
        reviewCount: 3,
        refundPolicy:
            'Możliwość zmiany terminu zajęć do 24h przed. Zwrot niewykorzystanych godzin zgodnie z regulaminem.',
        instructors: [
            {
                uuid: '9f1a2b3c-4d5e-4f6a-8b7c-1d2e3f4a5b6c',
                firstName: 'Paweł',
                lastName: 'Zieliński',
                avatarUrl:
                    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop&q=80',
                description:
                    'Instruktor motocyklowy, duży nacisk na płynność i prawidłową pozycję.',
                categories: ['A1', 'A2', 'A'],
                experienceYears: 14,
                languages: ['pl'],
                stats: { ratingAvg: 4.9, reviewCount: 301 },
            },
            {
                uuid: '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
                firstName: 'Ewa',
                lastName: 'Krawczyk',
                avatarUrl:
                    'https://images.unsplash.com/photo-1548142813-c348350df52b?w=400&auto=format&fit=crop&q=80',
                description:
                    'Cierpliwe podejście, dobre przygotowanie do jazdy w mieście i parkowania.',
                categories: ['B'],
                experienceYears: 8,
                languages: ['pl'],
                stats: { ratingAvg: 4.6, reviewCount: 142 },
            },
        ],
        vehicles: [
            {
                uuid: '0f1e2d3c-4b5a-4c6d-8e9f-1a2b3c4d5e6f',
                kind: 'motorcycle',
                brand: 'Honda',
                model: 'CB125R',
                year: 2023,
                category: 'A1',
                fuelType: 'petrol',
                features: [],
                adaptations: [],
                images: [
                    'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=1200&auto=format&fit=crop&q=80',
                ],
            },
            {
                uuid: 'bb3c4d5e-6f70-4a1b-8c2d-3e4f5a6b7c8d',
                kind: 'car',
                brand: 'Hyundai',
                model: 'i20',
                year: 2021,
                category: 'B',
                gearbox: 'manual',
                fuelType: 'petrol',
                features: ['ac'],
                adaptations: [],
                images: [
                    'https://images.unsplash.com/photo-1605559424843-9e8b2d0c9466?w=1200&auto=format&fit=crop&q=80',
                ],
            },
        ],
        reviews: [
            {
                uuid: '6d7e8f90-1234-4a5b-8c9d-0e1f2a3b4c5d',
                authorFirstName: 'Bartosz',
                authorLastName: 'Lis',
                rating: 5,
                comment:
                    'A2 zdane za pierwszym! Świetne przygotowanie na placu.',
                date: '2026-01-10T14:05:00+00:00',
                category: 'A2',
            },
            {
                uuid: '7e8f9012-3456-4b7c-9d0e-1f2a3b4c5d6e',
                authorFirstName: 'Natalia',
                authorLastName: 'Kaczmarek',
                rating: 4,
                comment:
                    'Fajne motocykle i konkretne wskazówki, czasem ciężko o terminy.',
                date: '2025-12-28T19:20:00+00:00',
                category: 'A',
            },
            {
                uuid: '8f901234-5678-4c9d-0e1f-2a3b4c5d6e7f',
                authorFirstName: 'Łukasz',
                authorLastName: 'Nowak',
                rating: 5,
                comment: 'Dobra organizacja i świetna atmosfera na zajęciach.',
                date: '2025-12-15T08:30:00+00:00',
                category: 'B',
            },
        ],
    });

export const schoolGdanskDetails: DrivingSchoolDetails =
    drivingSchoolDetailsSchema.parse({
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
                firstName: 'Tomasz',
                lastName: 'Lis',
                avatarUrl:
                    'https://images.unsplash.com/photo-1552374196-c4e7ffc6e126?w=400&auto=format&fit=crop&q=80',
                categories: ['C', 'C+E'],
                description:
                    'Praktyczne podejście, dużo manewrów i pracy z naczepą.',
                experienceYears: 11,
                languages: ['pl'],
                stats: { ratingAvg: 4.6, reviewCount: 98 },
            },
            {
                uuid: '1b2c3d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d',
                firstName: 'Piotr',
                lastName: 'Malinowski',
                avatarUrl:
                    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80',
                categories: ['C1', 'C1+E'],
                description:
                    'Świetny w tłumaczeniu technicznych aspektów prowadzenia i manewrów.',
                experienceYears: 10,
                languages: ['pl'],
                stats: { ratingAvg: 4.5, reviewCount: 76 },
            },
        ],
        vehicles: [
            {
                uuid: '2c3d4e5f-6071-4a8b-9c0d-1e2f3a4b5c6d',
                kind: 'truck',
                brand: 'MAN',
                model: 'TGL 7.5',
                year: 2020,
                category: 'C1',
                gearbox: 'manual',
                fuelType: 'diesel',
                features: ['rearCamera', 'parkingSensors', 'ac'],
                adaptations: [],
                images: [
                    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&auto=format&fit=crop&q=80',
                ],
            },
            {
                uuid: '3d4e5f60-7182-4b9c-0d1e-2f3a4b5c6d7e',
                kind: 'tractorTrailer',
                brand: 'DAF',
                model: 'XF + naczepa',
                year: 2019,
                category: 'C+E',
                gearbox: 'manual',
                fuelType: 'diesel',
                features: ['parkingSensors', 'ac'],
                adaptations: [],
                images: [
                    'https://images.unsplash.com/photo-1520569499329-1b1bb74c1be9?w=1200&auto=format&fit=crop&q=80',
                ],
            },
        ],
        reviews: [
            {
                uuid: '9394a5b6-c7d8-4a1b-9c2d-3e4f5a6b7c8d',
                authorFirstName: 'Krzysztof',
                authorLastName: 'Wójcik',
                rating: 5,
                comment:
                    'C+E zdane, instruktor mega konkretny. Dużo ćwiczeń z naczepą.',
                date: '2026-01-08T07:50:00+00:00',
                category: 'C+E',
            },
            {
                uuid: 'a5b6c7d8-e9f0-4b2c-8d3e-4f5a6b7c8d9e',
                authorFirstName: 'Daniel',
                authorLastName: 'Krawiec',
                rating: 4,
                comment:
                    'Dobry plac i podejście, przydałoby się więcej terminów popołudniami.',
                date: '2025-12-22T16:30:00+00:00',
                category: 'C',
            },
            {
                uuid: 'b6c7d8e9-f012-4c3d-9e4f-5a6b7c8d9e0f',
                authorFirstName: 'Artur',
                authorLastName: 'Maj',
                rating: 5,
                comment: 'C1 bardzo sprawnie, super przygotowanie do manewrów.',
                date: '2025-12-10T11:05:00+00:00',
                category: 'C1',
            },
        ],
    });

export const schoolWroclawDetails: DrivingSchoolDetails =
    drivingSchoolDetailsSchema.parse({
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
                firstName: 'Andrzej',
                lastName: 'Wójcik',
                avatarUrl:
                    'https://images.unsplash.com/photo-1525134479668-1bee5c7c6845?w=400&auto=format&fit=crop&q=80',
                categories: ['D', 'D+E'],
                description:
                    'Doświadczony instruktor autobusowy, świetnie tłumaczy ocenę gabarytu.',
                experienceYears: 13,
                languages: ['pl'],
                stats: { ratingAvg: 4.4, reviewCount: 64 },
            },
            {
                uuid: 'd8e9f012-3456-4e7f-9012-3a4b5c6d7e8f',
                firstName: 'Karolina',
                lastName: 'Szymańska',
                avatarUrl:
                    'https://images.unsplash.com/photo-1524503033411-f1ce573dbe1c?w=400&auto=format&fit=crop&q=80',
                categories: ['D1', 'D1+E', 'B'],
                description:
                    'Bardzo dobra organizacja zajęć i praca nad pewnością w ruchu miejskim.',
                experienceYears: 7,
                languages: ['pl'],
                stats: { ratingAvg: 4.6, reviewCount: 91 },
            },
        ],
        vehicles: [
            {
                uuid: 'e9f01234-5678-4f90-1234-5c6d7e8f9012',
                kind: 'bus',
                brand: 'Mercedes-Benz',
                model: 'Citaro',
                year: 2018,
                category: 'D',
                gearbox: 'automatic',
                fuelType: 'diesel',
                features: ['rearCamera', 'parkingSensors', 'ac'],
                adaptations: [],
                images: [
                    'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=1200&auto=format&fit=crop&q=80',
                ],
            },
            {
                uuid: 'f0123456-7890-4a1b-8c2d-3e4f5a6b7c8d',
                kind: 'bus',
                brand: 'Iveco',
                model: 'Daily (minibus)',
                year: 2020,
                category: 'D1',
                gearbox: 'manual',
                fuelType: 'diesel',
                features: ['ac'],
                adaptations: [],
                images: [
                    'https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?w=1200&auto=format&fit=crop&q=80',
                ],
            },
        ],
        reviews: [
            {
                uuid: '7890abcd-ef01-4234-8a56-7f9012345678',
                authorFirstName: 'Monika',
                authorLastName: 'Lewandowska',
                rating: 5,
                comment:
                    'D zdane! Mega pomocne wskazówki z oceną gabarytu i łuków.',
                date: '2026-01-14T13:25:00+00:00',
                category: 'D',
            },
            {
                uuid: '890abcde-f012-4345-8a67-901234567890',
                authorFirstName: 'Rafał',
                authorLastName: 'Kowal',
                rating: 4,
                comment:
                    'D1 bardzo OK, fajny autobus. Trochę mało terminów w weekend.',
                date: '2025-12-29T10:00:00+00:00',
                category: 'D1',
            },
            {
                uuid: '90abcdef-0123-4456-8a78-012345678901',
                authorFirstName: 'Patryk',
                authorLastName: 'Nowicki',
                rating: 4,
                comment: 'B dobrze poprowadzone, dużo jazdy w mieście.',
                date: '2025-12-12T17:40:00+00:00',
                category: 'B',
            },
        ],
    });

const SCHOOL_DETAILS_MAP: Record<string, DrivingSchoolDetails> = {
    [schoolWarsawDetails.uuid]: schoolWarsawDetails,
    [schoolKrakowDetails.uuid]: schoolKrakowDetails,
    [schoolGdanskDetails.uuid]: schoolGdanskDetails,
    [schoolWroclawDetails.uuid]: schoolWroclawDetails,
};

export const getSchoolDetails = (uuid: string): DrivingSchoolDetails | null =>
    safeGet(SCHOOL_DETAILS_MAP, uuid);
