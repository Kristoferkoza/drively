import type { DrivingSchools } from './schemas';

export const exampleSchools: DrivingSchools = {
    items: [
        {
            uuid: 'b6b5f4e8-7c2a-4f8d-8b9f-3b9c2d1a5d11',
            name: 'OSK Turbo',
            imageUrl:
                'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800',
            rating: 5,
            passRate: 63,
            address: 'ul. Długa 12',
            city: 'Warszawa',
            categories: ['B', 'A', 'C'],

            instructors: [
                {
                    id: 'inst-turbo-1',
                    firstName: 'Marek',
                    lastName: 'Nowak',
                    avatarUrl:
                        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=256',
                    rating: 4.9,
                    categories: ['B', 'A'],
                },
                {
                    id: 'inst-turbo-2',
                    firstName: 'Agnieszka',
                    lastName: 'Kowalska',
                    avatarUrl:
                        'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=256',
                    rating: 4.7,
                    categories: ['B', 'C'],
                },
            ],

            courses: [
                {
                    uuid: 'c1d2e3f4-1111-4a22-8b33-444455556666',
                    category: 'B',
                    basePrice: 3499,
                    theoryHours: 30,
                    practiceHours: 30,
                    installmentAvailable: true,
                    installmentMonths: 10,
                    extras: [
                        {
                            id: 'extra-b-1',
                            name: 'Dodatkowe 2h jazd',
                            description:
                                'Idealne, jeśli chcesz doszlifować manewry.',
                            price: 260,
                        },
                        {
                            id: 'extra-b-2',
                            name: 'Egzamin wewnętrzny (praktyka)',
                            description:
                                'Symulacja egzaminu z informacją zwrotną.',
                            price: 120,
                        },
                    ],
                },
                {
                    uuid: 'c1d2e3f4-7777-4a22-8b33-444455556666',
                    category: 'A',
                    basePrice: 2999,
                    theoryHours: 30,
                    practiceHours: 20,
                    installmentAvailable: true,
                    installmentMonths: 8,
                    extras: [
                        {
                            id: 'extra-a-1',
                            name: 'Dodatkowe 2h jazd (motocykl)',
                            description: 'Trening slalomu i wolnych manewrów.',
                            price: 300,
                        },
                    ],
                },
            ],
        },
        {
            uuid: '2a8a2d3c-0b45-4a7d-8a10-1c2d3e4f5a66',
            name: 'Szkoła Jazdy Prometeusz',
            imageUrl:
                'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800',
            rating: 4,
            passRate: 58,
            address: 'al. Jana Pawła II 45',
            city: 'Kraków',
            categories: ['B', 'B+E'],

            instructors: [
                {
                    id: 'inst-pro-1',
                    firstName: 'Piotr',
                    lastName: 'Wójcik',
                    avatarUrl:
                        'https://images.unsplash.com/photo-1552058544-f2b08422138a?w=256',
                    rating: 4.6,
                    categories: ['B', 'B+E'],
                },
                {
                    id: 'inst-pro-2',
                    firstName: 'Karolina',
                    lastName: 'Zielińska',
                    avatarUrl:
                        'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=256',
                    rating: 4.4,
                    categories: ['B'],
                },
            ],

            courses: [
                {
                    uuid: '9f2c3d4e-aaaa-4bbb-8ccc-111122223333',
                    category: 'B',
                    basePrice: 3790,
                    theoryHours: 30,
                    practiceHours: 32,
                    installmentAvailable: true,
                    installmentMonths: 12,
                    extras: [
                        {
                            id: 'pro-b-1',
                            name: 'Dodatkowe 4h jazd',
                            description:
                                'Pakiet polecany przed egzaminem państwowym.',
                            price: 480,
                        },
                    ],
                },
                {
                    uuid: '9f2c3d4e-dddd-4bbb-8ccc-111122223333',
                    category: 'B+E',
                    basePrice: 1290,
                    theoryHours: 10,
                    practiceHours: 8,
                    installmentAvailable: false,
                    extras: [
                        {
                            id: 'pro-be-1',
                            name: 'Dodatkowe 1h z przyczepą',
                            description: 'Trening cofania i łuków na placu.',
                            price: 220,
                        },
                    ],
                },
            ],
        },
        {
            uuid: '7d1b3c2a-9a88-4f6d-9c10-ff0011223344',
            name: 'OSK Zielona Fala',
            imageUrl:
                'https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?w=800',
            rating: 3,
            passRate: 49,
            address: 'ul. Grunwaldzka 7',
            city: 'Gdańsk',
            categories: ['B', 'AM'],

            instructors: [
                {
                    id: 'inst-zf-1',
                    firstName: 'Tomasz',
                    lastName: 'Lewandowski',
                    avatarUrl:
                        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=256',
                    rating: 4.2,
                    categories: ['B'],
                },
                {
                    id: 'inst-zf-2',
                    firstName: 'Natalia',
                    lastName: 'Sikora',
                    avatarUrl:
                        'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=256',
                    rating: 4.3,
                    categories: ['AM', 'B'],
                },
            ],

            courses: [
                {
                    uuid: '4b3a2c1d-1234-4f5a-8b9c-0d1e2f3a4b5c',
                    category: 'B',
                    basePrice: 3290,
                    theoryHours: 30,
                    practiceHours: 30,
                    installmentAvailable: true,
                    installmentMonths: 9,
                    extras: [
                        {
                            id: 'zf-b-1',
                            name: 'Dodatkowe 2h jazd',
                            description:
                                'Wzmocnij pewność na skrzyżowaniach i rondach.',
                            price: 240,
                        },
                    ],
                },
                {
                    uuid: '4b3a2c1d-5678-4f5a-8b9c-0d1e2f3a4b5c',
                    category: 'AM',
                    basePrice: 1590,
                    theoryHours: 10,
                    practiceHours: 10,
                    installmentAvailable: false,
                    extras: [
                        {
                            id: 'zf-am-1',
                            name: 'Dodatkowe 1h jazd (skuter)',
                            description:
                                'Trening ruszania i hamowania awaryjnego.',
                            price: 140,
                        },
                    ],
                },
            ],
        },
    ],
    totalCount: 3,
};
