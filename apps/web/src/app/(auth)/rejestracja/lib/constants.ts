import type { RegisterFormValues } from './schemas';

type WizardStepId = 'personal' | 'credentials' | 'confirm';

export interface WizardStep {
    id: WizardStepId;
    label: string;
    fields: (keyof RegisterFormValues)[];
}

// Who you are, how you will sign in, what you agree to. Short labels: they sit
// under the step dots and have to survive a 320px screen.
export const WIZARD_STEPS: WizardStep[] = [
    {
        id: 'personal',
        label: 'Dane',
        fields: ['firstName', 'lastName', 'birthDate', 'phone'],
    },
    {
        id: 'credentials',
        label: 'Logowanie',
        fields: ['email', 'password', 'confirmPassword'],
    },
    {
        id: 'confirm',
        label: 'Zgody',
        fields: ['confirmData', 'acceptTerms', 'acceptPrivacy'],
    },
];
