import type { RegisterFormValues } from './schemas';

export type WizardStepId = 'personal' | 'confirm';

export interface WizardStep {
    id: WizardStepId;
    label: string;
    fields: (keyof RegisterFormValues)[];
}

type Translate = (key: string) => string;

export const getWizardSteps = (t: Translate): WizardStep[] => [
    {
        id: 'personal',
        label: t('steps.personal.label'),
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
        label: t('steps.confirm.label'),
        fields: ['confirmData', 'acceptTerms', 'acceptPrivacy'],
    },
];
