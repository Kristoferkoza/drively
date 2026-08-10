'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useWatch } from 'react-hook-form';

import { Form } from '@/components/ui/form';

import { useFormStateErrorToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { createNextPathHref } from '@/lib/auth/next-path';

import { register } from '../lib/actions';
import { getWizardSteps } from '../lib/constants';
import { registerSchema, type RegisterFormValues } from '../lib/schemas';
import { StepConfirmation } from './StepConfirmation';
import { StepIndicator } from './StepIndicator';
import { StepPersonal } from './StepPersonal';
import { WizardNav } from './WizardNav';

const defaultValues: RegisterFormValues = {
    firstName: '',
    lastName: '',
    birthDate: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    confirmData: false,
    acceptTerms: false,
    acceptPrivacy: false,
};

interface RegisterWizardProps {
    nextPath?: string | null;
}

export const RegisterWizard = ({ nextPath }: RegisterWizardProps) => {
    const router = useRouter();
    const [stepIndex, setStepIndex] = useState(0);

    const { form, formRef, handleSubmit, pending, state } =
        useHookFormActionState({
            action: register,
            schema: registerSchema,
            defaultFormValues: defaultValues,
        });

    useFormStateErrorToast(state);

    const steps = useMemo(() => getWizardSteps(), []);
    const step = steps.at(stepIndex) ?? null;
    if (!step) throw Error('REGISTER ERROR');

    const allValues = useWatch({ control: form.control });
    const payload = JSON.stringify(allValues ?? defaultValues);

    const handleBack = () => {
        if (stepIndex === 0) {
            router.push(createNextPathHref('/logowanie', nextPath));
            return;
        }

        setStepIndex((i) => i - 1);
    };

    const handleNext = async () => {
        const success = await form.trigger(step.fields, { shouldFocus: true });
        if (!success) return;
        setStepIndex((i) => Math.min(i + 1, steps.length - 1));
    };

    return (
        <Form {...form}>
            <form
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-6"
                aria-label="Formularz rejestracji"
            >
                <StepIndicator
                    currentStep={stepIndex + 1}
                    totalSteps={steps.length}
                    labels={steps.map((s) => s.label)}
                />

                <input type="hidden" name="payload" value={payload} />
                {nextPath && (
                    <input type="hidden" name="next" value={nextPath} />
                )}

                {step.id === 'personal' && <StepPersonal />}
                {step.id === 'confirm' && <StepConfirmation />}

                <WizardNav
                    isFirst={stepIndex === 0}
                    isLast={stepIndex === steps.length - 1}
                    pending={pending}
                    onBack={handleBack}
                    onNext={handleNext}
                />
            </form>
        </Form>
    );
};
