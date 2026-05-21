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
            isRegistryVerified: true,
            categories: ['B', 'A', 'C'],
            courses: [
                {
                    uuid: 'c1d2e3f4-1111-4a22-8b33-444455556666',
                    category: 'B',
                    basePrice: 3499,
                },
                {
                    uuid: 'c1d2e3f4-7777-4a22-8b33-444455556666',
                    category: 'A',
                    basePrice: 2999,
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
            isRegistryVerified: true,
            categories: ['B', 'B+E'],
            courses: [
                {
                    uuid: '9f2c3d4e-aaaa-4bbb-8ccc-111122223333',
                    category: 'B',
                    basePrice: 3790,
                },
                {
                    uuid: '9f2c3d4e-dddd-4bbb-8ccc-111122223333',
                    category: 'B+E',
                    basePrice: 1290,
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
            isRegistryVerified: false,
            categories: ['B', 'AM'],
            courses: [
                {
                    uuid: '4b3a2c1d-1234-4f5a-8b9c-0d1e2f3a4b5c',
                    category: 'B',
                    basePrice: 3290,
                },
                {
                    uuid: '4b3a2c1d-5678-4f5a-8b9c-0d1e2f3a4b5c',
                    category: 'AM',
                    basePrice: 1590,
                },
            ],
        },
    ],
    totalCount: 3,
};
