import { useRouter } from 'next/navigation';

import { useWatch } from 'react-hook-form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { authRoutes } from '@/lib/routes';

import { deleteAccountAction } from '../../lib/actions';
import { deleteAccountSchema } from '../../lib/schemas';

const EMPTY_VALUES = { confirmation: '', currentPassword: '' };

export const useDeleteAccountForm = (onDeleted: () => void) => {
    const router = useRouter();

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: deleteAccountAction,
            schema: deleteAccountSchema,
            defaultFormValues: EMPTY_VALUES,
        });

    const confirmation = useWatch({
        control: form.control,
        name: 'confirmation',
    });

    const reset = () => form.reset(EMPTY_VALUES);

    useFormStateToast(state, {
        onSuccess: () => {
            onDeleted();
            reset();
            router.replace(authRoutes.login.format());
            router.refresh();
        },
    });

    return {
        confirmation,
        form,
        formRef,
        handleDeleteAccount: handleSubmit,
        pending,
        reset,
    };
};
