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
