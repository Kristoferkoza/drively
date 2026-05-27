import {
    Bike,
    Bus,
    Car,
    TramFront,
    Truck,
    type LucideIcon,
} from 'lucide-react';

import type { LicenseCategory, LicenseEligibility } from './schemas';

export const LICENSE_CATEGORY_ICONS = {
    bike: Bike,
    car: Car,
    truck: Truck,
    bus: Bus,
    tram: TramFront,
} satisfies Record<string, LucideIcon>;

const legacyEligibility = (minAgeYears: number): LicenseEligibility => ({
    status: 'UNKNOWN',
    minAgeYears,
    eligibleFrom: null,
    licenseAgeDate: null,
    canStartCourse: true,
    canObtainLicense: false,
    requiresGuardianConsent: false,
    requiresMedicalCertificate: true,
    requiresPsychologicalCertificate: false,
    requiresExistingLicenseCategory: null,
    requiredDocuments: [],
    legalNotes: [],
});

const category = (
    order: number,
    code: LicenseCategory['code'],
    description: string,
    iconKey: LicenseCategory['iconKey'],
    minAgeYears: number,
): LicenseCategory => ({
    uuid: `00000000-0000-4000-8000-${String(order).padStart(12, '0')}`,
    displayOrder: order,
    code,
    name: code,
    description,
    iconKey,
    minAgeYears,
    minimumAgeNote: '',
    courseStartOffsetMonths: 3,
    allowsUnderageLicense: false,
    underageRestrictionNote: '',
    requiresGuardianConsentUnder18: true,
    requiresMedicalCertificate: true,
    requiresPsychologicalCertificate: false,
    requiresExistingLicenseCategory: '',
    existingLicenseMinYears: null,
    isProfessional: false,
    professionalQualificationNote: '',
    legalNote: '',
    eligibility: legacyEligibility(minAgeYears),
});

/**
 * Static category fixture kept only for tests, demos and Storybook-like previews.
 * Runtime application screens should fetch categories from `/api/v1/licensing/categories/`.
 */
export const fallbackLicenseCategories: LicenseCategory[] = [
    category(10, 'AM', 'Motorowery', 'bike', 14),
    category(20, 'A1', 'Motocykle do 125 cm³', 'bike', 16),
    category(30, 'A2', 'Motocykle do 35 kW', 'bike', 17),
    category(40, 'A', 'Motocykle bez ograniczeń', 'bike', 24),
    category(50, 'B1', 'Czterokołowce', 'car', 16),
    category(60, 'B', 'Samochody osobowe', 'car', 17),
    category(70, 'B+E', 'Samochód z przyczepą', 'car', 17),
    category(80, 'C1', 'Samochody ciężarowe do 7,5 t', 'truck', 17),
    category(90, 'C1+E', 'C1 z przyczepą', 'truck', 17),
    category(100, 'C', 'Samochody ciężarowe', 'truck', 21),
    category(110, 'C+E', 'Ciężarówka z przyczepą', 'truck', 21),
    category(120, 'D1', 'Minibusy', 'bus', 21),
    category(130, 'D1+E', 'Minibus z przyczepą', 'bus', 21),
    category(140, 'D', 'Autobusy', 'bus', 24),
    category(150, 'D+E', 'Autobus z przyczepą', 'bus', 24),
    category(160, 'T', 'Ciągniki rolnicze', 'truck', 16),
    category(170, 'TRAM', 'Tramwaje', 'tram', 21),
];
