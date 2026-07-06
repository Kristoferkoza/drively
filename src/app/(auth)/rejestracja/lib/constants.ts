import type { RegisterFormValues } from './schemas';

export type WizardStepId = 'personal' | 'confirm';

export interface WizardStep {
    id: WizardStepId;
    label: string;
    fields: (keyof RegisterFormValues)[];
}

export const getWizardSteps = (): WizardStep[] => [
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
        id: 'confirm',
        label: 'Zgody',
        fields: ['confirmData', 'acceptTerms', 'acceptPrivacy'],
    },
];
