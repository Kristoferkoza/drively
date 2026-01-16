'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useWatch } from 'react-hook-form';

import { LogoLink } from '@/components/LogoLink';
import { Form } from '@/components/ui/form';

import { useFormStateErrorToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { safeGet } from '@/utils/safeGet';

import { register } from '../lib/actions';
import { getWizardSteps } from '../lib/constants';
import { registerSchema, type RegisterFormValues } from '../lib/schemas';
// import { StepConfirmation } from './StepConfirmation';
import { StepIndicator } from './StepIndicator';
// import { StepInstructorDetails } from './StepInstructorDetails';
// import { StepPersonal } from './StepPersonal';
// import { StepRole } from './StepRole';
// import { StepStudentInfo } from './StepStudentInfo';
import { WizardNav } from './WizardNav';

const defaultValues: RegisterFormValues = {
    role: null,
    firstName: '',
    lastName: '',
    birthDate: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    categories: [],
    schoolCodes: [],
    confirmData: false,
    acceptTerms: false,
};

export const RegisterWizard = () => {
    const router = useRouter();
    const [stepIndex, setStepIndex] = useState(0);

    const { form, formRef, handleSubmit, pending, state } =
        useHookFormActionState({
            action: register,
            schema: registerSchema,
            defaultFormValues: defaultValues,
        });

    useFormStateErrorToast(state);

    const role = form.watch('role');
    const steps = useMemo(() => getWizardSteps(role), [role]);
    const step = safeGet(steps, stepIndex);
    if (!step) throw Error('REGISTER ERROR'); // NOTE: should never happen

    // ✅ To jest klucz: bierzemy całe wartości RHF i wysyłamy jako JSON w hidden input.
    const allValues = useWatch({ control: form.control });
    const payload = JSON.stringify(allValues ?? defaultValues);

    const handleBack = () => {
        if (stepIndex === 0) router.push('/auth/login');
        else setStepIndex((i) => i - 1);
    };

    const handleNext = async () => {
        // ✅ Walidujemy tylko pola z bieżącego kroku
        const ok = await form.trigger(step.fields, { shouldFocus: true });
        if (!ok) return;

        setStepIndex((i) => Math.min(i + 1, steps.length - 1));
    };

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-6"
                aria-label="Formularz rejestracji"
            >
                <LogoLink />

                <StepIndicator
                    currentStep={stepIndex + 1}
                    totalSteps={steps.length}
                    labels={steps.map((s) => s.label)}
                />

                <input type="hidden" name="payload" value={payload} />

                {/* {step.id === 'role' && <StepRole />}
                {step.id === 'personal' && <StepPersonal />}
                {step.id === 'details' &&
                    (role === 'instructor' ? (
                        <StepInstructorDetails />
                    ) : (
                        <StepStudentInfo />
                    ))}
                {step.id === 'confirm' && <StepConfirmation />} */}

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
