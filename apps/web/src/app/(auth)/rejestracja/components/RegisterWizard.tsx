'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useWatch } from 'react-hook-form';

import { Form } from '@/components/ui/form';

import { useFormStateErrorToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes } from '@/lib/routes';

import { register } from '../lib/actions';
import { WIZARD_STEPS } from '../lib/constants';
import {
    REGISTER_DRAFT_KEY,
    isDraftEmpty,
    readDraft,
    toDraft,
} from '../lib/draft';
import {
    registerSchema,
    stepSchemas,
    type RegisterFormValues,
} from '../lib/schemas';
import { StepConfirmation } from './StepConfirmation';
import { StepCredentials } from './StepCredentials';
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

    const steps = WIZARD_STEPS;
    const step = steps.at(stepIndex) ?? null;
    if (!step) throw Error('REGISTER ERROR');

    const allValues = useWatch({ control: form.control });
    const payload = JSON.stringify(allValues ?? defaultValues);

    // Restored after mount, never through `defaultValues`: the server renders this
    // form too, and seeding it from storage would not match what it sent. Only the
    // answers come back, not the step, which would mean setting state in an effect.
    useEffect(() => {
        const draft = readDraft(sessionStorage.getItem(REGISTER_DRAFT_KEY));
        if (!draft) return;

        form.reset({ ...defaultValues, ...draft.values });
    }, [form]);

    // Leaving this page drops the wizard's state, which lives in memory only.
    // Keep the answers so coming back is not starting over.
    useEffect(() => {
        const draft = toDraft(form.getValues());
        if (isDraftEmpty(draft)) return;

        sessionStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify(draft));
    }, [form, allValues]);

    useEffect(() => {
        if (state.success) sessionStorage.removeItem(REGISTER_DRAFT_KEY);
    }, [state.success]);

    const handleBack = () => {
        if (stepIndex === 0) {
            router.push(
                createNextPathHref(authRoutes.login.format(), nextPath),
            );
            return;
        }

        setStepIndex((i) => i - 1);
    };

    // Validate against this step's own schema, not the form's. The shared
    // resolver answers for every field at once, so using it to leave a step
    // also marks the later steps failed before they have been shown.
    const handleNext = () => {
        const result = stepSchemas[step.id].safeParse(form.getValues());

        form.clearErrors(step.fields);

        if (!result.success) {
            const fieldOf = (issue: { path: PropertyKey[] }) =>
                issue.path[0] as keyof RegisterFormValues;

            // One field can fail twice - an empty phone number is both missing
            // and malformed. Keep the first message, or "podaj poprawny numer"
            // would answer a field nobody filled in.
            const firstPerField = new Map<keyof RegisterFormValues, string>();
            result.error.issues.forEach((issue) => {
                const name = fieldOf(issue);
                if (!firstPerField.has(name))
                    firstPerField.set(name, issue.message);
            });

            firstPerField.forEach((message, name) =>
                form.setError(name, { type: 'manual', message }),
            );
            const [firstIssue] = result.error.issues;
            if (firstIssue) form.setFocus(fieldOf(firstIssue));
            return;
        }

        setStepIndex((i) => Math.min(i + 1, steps.length - 1));
    };

    return (
        <Form {...form}>
            <form
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                // Tighter on a phone, so the first step's next button fits on a 844 px screen.
                className="space-y-4 sm:space-y-6"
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
                {step.id === 'credentials' && <StepCredentials />}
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
