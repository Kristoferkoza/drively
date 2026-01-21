import { Bike, Bus, Car, Truck, type LucideIcon } from "lucide-react";

interface LicenseCategory {
    id: string,
    name: string,
    description: string,
    icon: LucideIcon,
    minAge: number
}

export const licenseCategories: LicenseCategory[]  = [
    {
        id: 'AM',
        name: 'AM',
        description: 'Motorowery',
        icon: Bike,
        minAge: 14,
    },
    {
        id: 'A1',
        name: 'A1',
        description: 'Motocykle do 125cm³',
        icon: Bike,
        minAge: 16,
    },
    {
        id: 'A2',
        name: 'A2',
        description: 'Motocykle do 35kW',
        icon: Bike,
        minAge: 18,
    },
    {
        id: 'A',
        name: 'A',
        description: 'Motocykle bez ograniczeń',
        icon: Bike,
        minAge: 24,
    },
    {
        id: 'B1',
        name: 'B1',
        description: 'Czterokołowce',
        icon: Car,
        minAge: 16,
    },
    {
        id: 'B',
        name: 'B',
        description: 'Samochody osobowe',
        icon: Car,
        minAge: 18,
    },
    {
        id: 'C',
        name: 'C',
        description: 'Samochody ciężarowe',
        icon: Truck,
        minAge: 21,
    },
    { id: 'D', name: 'D', description: 'Autobusy', icon: Bus, minAge: 24 },
    {
        id: 'BE',
        name: 'B+E',
        description: 'Samochód z przyczepą',
        icon: Car,
        minAge: 18,
    },
    {
        id: 'CE',
        name: 'C+E',
        description: 'Ciężarówka z przyczepą',
        icon: Truck,
        minAge: 21,
    },
    {
        id: 'DE',
        name: 'D+E',
        description: 'Autobus z przyczepą',
        icon: Bus,
        minAge: 24,
    },
];
