import type { RegisterFormValues, RegisterRole } from './schemas';

export type WizardStepId = 'role' | 'personal' | 'details' | 'confirm';

export interface WizardStep {
    id: WizardStepId;
    label: string;
    fields: (keyof RegisterFormValues)[];
};

export const getWizardSteps = (role: RegisterRole | null): WizardStep[] => {
    const base: WizardStep[] = [
        { id: 'role', label: 'Rola', fields: ['role'] },
        {
            id: 'personal',
            label: 'Dane',
            fields: [
                'firstName',
                'lastName',
                'birthDate',
                'email',
                'phone',
                'password',
                'confirmPassword',
            ],
        },
        {
            id: 'details',
            label: role === 'instructor' ? 'Szczegóły' : 'Informacje',
            fields: role === 'instructor' ? ['categories', 'schoolCodes'] : [],
        },
        {
            id: 'confirm',
            label: 'Potwierdzenie',
            fields: ['confirmData', 'acceptTerms'],
        },
    ];

    return base;
};

export const CATEGORY_OPTIONS = [
    { value: 'AM', label: 'AM' },
    { value: 'A1', label: 'A1' },
    { value: 'A2', label: 'A2' },
    { value: 'A', label: 'A' },
    { value: 'B1', label: 'B1' },
    { value: 'B', label: 'B' },
    { value: 'C1', label: 'C1' },
    { value: 'C', label: 'C' },
    { value: 'D1', label: 'D1' },
    { value: 'D', label: 'D' },
    { value: 'BE', label: 'B+E' },
    { value: 'CE', label: 'C+E' },
    { value: 'DE', label: 'D+E' },
    { value: 'T', label: 'T' },
] as const;
