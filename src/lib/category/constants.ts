import { Bike, Bus, Car, Truck, type LucideIcon } from 'lucide-react';

import type { LicenseCategory } from './schemas';

export const LICENSE_CATEGORY_ICONS = {
    bike: Bike,
    car: Car,
    truck: Truck,
    bus: Bus,
} satisfies Record<string, LucideIcon>;

export const licenseCategories: LicenseCategory[] = [
    {
        uuid: '0b7b5d8a-2b88-4dd9-9d9f-1d8f4e2c9f01',
        name: 'AM',
        description: 'Motorowery',
        iconKey: 'bike',
        minAge: 14,
    },
    {
        uuid: '2a2b8b7e-1e54-4c74-9f79-9f0c7c8a1c12',
        name: 'A1',
        description: 'Motocykle do 125cm³',
        iconKey: 'bike',
        minAge: 16,
    },
    {
        uuid: '4e1a2c2d-7e3e-4f1a-8a60-b7e6baf2b8c3',
        name: 'A2',
        description: 'Motocykle do 35kW',
        iconKey: 'bike',
        minAge: 18,
    },
    {
        uuid: 'c9a2c9ab-6d2d-4b9e-9c2b-2e3f5c6a7b81',
        name: 'A',
        description: 'Motocykle bez ograniczeń',
        iconKey: 'bike',
        minAge: 24,
    },
    {
        uuid: '6f6c3e2c-9b0c-4c54-8c3a-1e2f3a4b5c6d',
        name: 'B1',
        description: 'Czterokołowce',
        iconKey: 'car',
        minAge: 16,
    },
    {
        uuid: '9d1e2f3a-4b5c-4d6e-8f70-1a2b3c4d5e6f',
        name: 'B',
        description: 'Samochody osobowe',
        iconKey: 'car',
        minAge: 18,
    },
    {
        uuid: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        name: 'C',
        description: 'Samochody ciężarowe',
        iconKey: 'truck',
        minAge: 21,
    },
    {
        uuid: 'b7c8d9e0-1234-4abc-9def-0123456789ab',
        name: 'C1',
        description: 'Samochody ciężarowe do 7,5t',
        iconKey: 'truck',
        minAge: 18,
    },

    {
        uuid: '3b4c5d6e-7f80-4a9b-8c7d-6e5f4a3b2c1d',
        name: 'D',
        description: 'Autobusy',
        iconKey: 'bus',
        minAge: 24,
    },
    {
        uuid: 'c1d2e3f4-5678-4a1b-9c2d-3e4f5a6b7c8d',
        name: 'D1',
        description: 'Minibusy do 16 osób',
        iconKey: 'bus',
        minAge: 21,
    },
    {
        uuid: 'd2a3b4c5-6789-4cde-8f01-23456789abcd',
        name: 'T',
        description: 'Ciągniki rolnicze',
        iconKey: 'truck',
        minAge: 16,
    },
    {
        uuid: '7a8b9c0d-1e2f-4a3b-8c9d-0e1f2a3b4c5e',
        name: 'B+E',
        description: 'Samochód z przyczepą',
        iconKey: 'car',
        minAge: 18,
    },
    {
        uuid: '8c9d0e1f-2a3b-4c5d-8e9f-0a1b2c3d4e5f',
        name: 'C+E',
        description: 'Ciężarówka z przyczepą',
        iconKey: 'truck',
        minAge: 21,
    },
    {
        uuid: 'e3f4a5b6-7890-4abc-8def-1234567890ab',
        name: 'C1+E',
        description: 'Samochody ciężarowe do 7,5t z przyczepą',
        iconKey: 'truck',
        minAge: 18,
    },

    {
        uuid: '0e1f2a3b-4c5d-4e6f-8a9b-1c2d3e4f5a6b',
        name: 'D+E',
        description: 'Autobus z przyczepą',
        iconKey: 'bus',
        minAge: 24,
    },
    {
        uuid: 'f4a5b6c7-8901-4def-9a01-234567890abc',
        name: 'D1+E',
        description: 'Minibusy do 16 osób z przyczepą',
        iconKey: 'bus',
        minAge: 21,
    },
];
