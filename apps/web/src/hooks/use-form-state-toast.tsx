'use client';

import { useEffect } from 'react';

import { toast } from 'sonner';

import { useAsRef } from '@/hooks/use-as-ref';
import { CONTACT_ADMIN_MESSAGE } from '@/lib/errors';
import type { FormState } from '@/types/form-state';

interface UseFormStateToastOptions<TState extends FormState> {
    showSuccessToast?: boolean;
    showErrorToast?: boolean;
    errorDescription?: string;
    onSuccess?: (state: TState) => void;
    onError?: (state: TState) => void;
}

export const useFormStateToast = <TState extends FormState>(
    state: TState,
    options: UseFormStateToastOptions<TState> = {},
) => {
    const optionsRef = useAsRef(options);

    useEffect(() => {
        if (!state.message) return;

        const {
            showSuccessToast = true,
            showErrorToast = true,
            errorDescription,
            onSuccess,
            onError,
        } = optionsRef.current;

        if (state.success) {
            if (showSuccessToast) {
                toast.success(state.message, {
                    description: state.description,
                });
            }

            onSuccess?.(state);
            return;
        }

        if (showErrorToast) {
            toast.error(state.message, {
                description: errorDescription ?? state.description,
            });
        }

        onError?.(state);
    }, [optionsRef, state]);
};

export const useFormStateErrorToast = (state: FormState) => {
    useFormStateToast(state, {
        errorDescription: CONTACT_ADMIN_MESSAGE,
    });
};
