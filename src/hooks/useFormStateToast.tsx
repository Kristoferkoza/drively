'use client';

import { useEffect } from 'react';

import { toast } from 'sonner';

import { CONTACT_ADMIN_MESSAGE } from '@/lib/errors';
import type { FormState } from '@/types/formState';

export const useFormStateErrorToast = (state: FormState) => {
    useEffect(() => {
        if (state.message) {
            if (state.success) {
                toast.success(state.message, {
                    description: state.description,
                });
            } else {
                toast.error(state.message, {
                    description: CONTACT_ADMIN_MESSAGE,
                });
            }
        }
    }, [state]);
};
