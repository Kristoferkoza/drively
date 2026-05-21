import type { DrivingSchoolDetails } from './schemas';

export const exampleSchoolDetails: DrivingSchoolDetails[] = [
    {
        uuid: 'b6b5f4e8-7c2a-4f8d-8b9f-3b9c2d1a5d11',
        name: 'OSK Turbo',
        imageUrl:
            'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800',

        rating: 4.8,
        reviewCount: 128,
        passRate: 63,

        address: 'ul. Długa 12',
        city: 'Warszawa',

        categories: ['B', 'A', 'C'],
        description:
            'Nowoczesna szkoła jazdy w centrum Warszawy. Elastyczne grafiki jazd, własny plac manewrowy i świetne przygotowanie do egzaminu.',

        phone: '+48 600 100 200',
        email: 'kontakt@oskturboo.pl',
        website: 'oskturboo.pl',
        openingHours: 'Pon-Pt 08:00-20:00, Sob 09:00-14:00',
        registryNumber: 'OSK/WA/123/2026',
        registryAuthority: 'Prezydent m.st. Warszawy',
        registryVerifiedAt: new Date('2026-04-08T10:00:00+02:00'),
        isRegistryVerified: true,

        instructors: [
            {
                uuid: '0d8f4d1a-0d12-4b6c-9c8a-111111111111',
                name: 'Marek Nowak',
                avatarUrl: null,
                rating: 4.9,
                experience: 11,
                categories: ['B', 'A'],
            },
            {
                uuid: '0d8f4d1a-0d12-4b6c-9c8a-222222222222',
                name: 'Anna Krawczyk',
                avatarUrl: null,
                rating: 4.7,
                experience: 7,
                categories: ['B', 'C'],
            },
        ],

        vehicles: [
            {
                uuid: '7d7b2c3a-aaaa-4cdd-9eee-000000000001',
                brand: 'Toyota',
                model: 'Yaris',
                year: 2022,
                licenseCategory: 'B',
            },
            {
                uuid: '7d7b2c3a-aaaa-4cdd-9eee-000000000002',
                brand: 'Hyundai',
                model: 'i20',
                year: 2021,
                licenseCategory: 'B',
            },
            {
                uuid: '7d7b2c3a-aaaa-4cdd-9eee-000000000003',
                brand: 'Yamaha',
                model: 'MT-07',
                year: 2020,
                licenseCategory: 'A',
            },
        ],

        reviews: [
            {
                uuid: 'a1b2c3d4-0000-4000-8000-000000000001',
                authorName: 'Kasia',
                authorAvatarUrl: null,
                category: 'B',
                rating: 5,
                date: new Date('2026-01-18'),
                comment:
                    'Super instruktorzy, dużo praktycznych wskazówek. Egzamin zdany za pierwszym!',
            },
            {
                uuid: 'a1b2c3d4-0000-4000-8000-000000000002',
                authorName: 'Tomek',
                authorAvatarUrl: null,
                category: 'A',
                rating: 4,
                date: new Date('2025-12-05'),
                comment:
                    'Fajna atmosfera i konkretne podejście. Motocykl w bardzo dobrym stanie.',
            },
            {
                uuid: 'a1b2c3d4-0000-4000-8000-000000000003',
                authorName: 'Michał',
                authorAvatarUrl: null,
                category: 'B',
                rating: 5,
                date: new Date('2025-11-22'),
                comment:
                    'Grafik jazd łatwo dopasować, świetne przygotowanie na placu.',
            },
        ],

        courses: [
            {
                uuid: 'c1d2e3f4-1111-4a22-8b33-444455556666',
                category: 'B',
                basePrice: 3499,
                theoryHours: 30,
                practiceHours: 30,
                installmentsAvailable: true,
            },
            {
                uuid: 'c1d2e3f4-7777-4a22-8b33-444455556666',
                category: 'A',
                basePrice: 2999,
                theoryHours: 20,
                practiceHours: 20,
                installmentsAvailable: false,
            },
        ],
    },

    {
        uuid: '2a8a2d3c-0b45-4a7d-8a10-1c2d3e4f5a66',
        name: 'Szkoła Jazdy Prometeusz',
        imageUrl:
            'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800',

        rating: 4.2,
        reviewCount: 76,
        passRate: 58,

        address: 'al. Jana Pawła II 45',
        city: 'Kraków',

        categories: ['B', 'B+E'],
        description:
            'Kursy w Krakowie prowadzone przez doświadczonych instruktorów. Specjalizacja w przygotowaniu do egzaminu państwowego i jazdach doszkalających.',

        phone: '+48 501 222 333',
        email: 'biuro@prometeusz-osk.pl',
        website: 'https://prometeusz-osk.pl',
        openingHours: 'Pon-Pt 09:00-19:00, Sob 10:00-14:00',
        registryNumber: 'OSK/KR/45/2026',
        registryAuthority: 'Prezydent Miasta Krakowa',
        registryVerifiedAt: new Date('2026-03-15T09:30:00+01:00'),
        isRegistryVerified: true,

        instructors: [
            {
                uuid: '0d8f4d1a-0d12-4b6c-9c8a-333333333333',
                name: 'Piotr Zieliński',
                avatarUrl: null,
                rating: 4.4,
                experience: 14,
                categories: ['B', 'B+E'],
            },
            {
                uuid: '0d8f4d1a-0d12-4b6c-9c8a-444444444444',
                name: 'Monika Wójcik',
                avatarUrl: null,
                rating: 4.1,
                experience: 6,
                categories: ['B'],
            },
        ],

        vehicles: [
            {
                uuid: '7d7b2c3a-aaaa-4cdd-9eee-000000000004',
                brand: 'Kia',
                model: 'Rio',
                year: 2021,
                licenseCategory: 'B',
            },
            {
                uuid: '7d7b2c3a-aaaa-4cdd-9eee-000000000005',
                brand: 'Skoda',
                model: 'Octavia',
                year: 2019,
                licenseCategory: 'B',
            },
            {
                uuid: '7d7b2c3a-aaaa-4cdd-9eee-000000000006',
                brand: 'Volkswagen',
                model: 'Passat',
                year: 2018,
                licenseCategory: 'B+E',
            },
        ],

        reviews: [
            {
                uuid: 'a1b2c3d4-0000-4000-8000-000000000004',
                authorName: 'Ola',
                authorAvatarUrl: null,
                category: 'B',
                rating: 5.0,
                date: new Date('2026-02-01'),
                comment:
                    'Świetne podejście i cierpliwość. Dużo ćwiczeń w trudnych miejscach egzaminacyjnych.',
            },
            {
                uuid: 'a1b2c3d4-0000-4000-8000-000000000005',
                authorName: 'Bartek',
                authorAvatarUrl: null,
                category: 'B+E',
                rating: 4.9,
                date: new Date('2025-10-14'),
                comment:
                    'Konkretnie i bez lania wody. Dobre przygotowanie do manewrów.',
            },
        ],

        courses: [
            {
                uuid: '9f2c3d4e-aaaa-4bbb-8ccc-111122223333',
                category: 'B',
                basePrice: 3790,
                theoryHours: 30,
                practiceHours: 30,
                installmentsAvailable: true,
            },
            {
                uuid: '9f2c3d4e-dddd-4bbb-8ccc-111122223333',
                category: 'B+E',
                basePrice: 1290,
                theoryHours: 10,
                practiceHours: 15,
                installmentsAvailable: false,
            },
        ],
    },

    {
        uuid: '7d1b3c2a-9a88-4f6d-9c10-ff0011223344',
        name: 'OSK Zielona Fala',
        imageUrl:
            'https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?w=800',

        rating: 3.6,
        reviewCount: 41,
        passRate: 49,

        address: 'ul. Grunwaldzka 7',
        city: 'Gdańsk',

        categories: ['B', 'AM'],
        description:
            'Kameralna szkoła jazdy w Gdańsku. Skupiamy się na spokojnym, metodycznym uczeniu oraz jeździe defensywnej.',

        phone: '+48 502 777 888',
        email: 'hello@zielonafala.pl',
        website: null,
        openingHours: 'Pon-Pt 08:00-18:00',
        registryNumber: 'OSK/GD/7/2026',
        registryAuthority: 'Prezydent Miasta Gdańska',
        registryVerifiedAt: null,
        isRegistryVerified: false,

        instructors: [
            {
                uuid: '0d8f4d1a-0d12-4b6c-9c8a-555555555555',
                name: 'Krzysztof Lewandowski',
                avatarUrl: null,
                rating: 3.9,
                experience: 9,
                categories: ['B', 'AM'],
            },
        ],

        vehicles: [
            {
                uuid: '7d7b2c3a-aaaa-4cdd-9eee-000000000007',
                brand: 'Opel',
                model: 'Corsa',
                year: 2017,
                licenseCategory: 'B',
            },
            {
                uuid: '7d7b2c3a-aaaa-4cdd-9eee-000000000008',
                brand: 'Romet',
                model: 'ZK 50',
                year: 2020,
                licenseCategory: 'AM',
            },
        ],

        reviews: [
            {
                uuid: 'a1b2c3d4-0000-4000-8000-000000000006',
                authorName: 'Natalia',
                authorAvatarUrl: null,
                category: 'B',
                rating: 4.2,
                date: new Date('2025-09-03'),
                comment:
                    'Dobre przygotowanie, spokojne podejście. Warto wziąć kilka dodatkowych jazd przed egzaminem.',
            },
            {
                uuid: 'a1b2c3d4-0000-4000-8000-000000000007',
                authorName: 'Paweł',
                authorAvatarUrl: null,
                category: 'AM',
                rating: 3.4,
                date: new Date('2025-08-19'),
                comment:
                    'W porządku, chociaż terminy bywały ograniczone. Instruktor OK.',
            },
        ],

        courses: [
            {
                uuid: '4b3a2c1d-1234-4f5a-8b9c-0d1e2f3a4b5c',
                category: 'B',
                basePrice: 3290,
                theoryHours: 30,
                practiceHours: 30,
                installmentsAvailable: true,
            },
            {
                uuid: '4b3a2c1d-5678-4f5a-8b9c-0d1e2f3a4b5c',
                category: 'AM',
                basePrice: 1590,
                theoryHours: 8,
                practiceHours: 10,
                installmentsAvailable: false,
            },
        ],
    },
];

export const getSchoolDetailsByUuid = (
    uuid: string,
): DrivingSchoolDetails | null => {
    return exampleSchoolDetails.find((s) => s.uuid === uuid) ?? null;
};

export const getSchoolDetails = async (
    uuid: string,
): Promise<DrivingSchoolDetails | null> => {
    await new Promise((r) => setTimeout(r, 150));
    return getSchoolDetailsByUuid(uuid);
};
