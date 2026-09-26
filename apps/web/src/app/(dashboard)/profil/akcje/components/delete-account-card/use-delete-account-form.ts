import { useRouter } from 'next/navigation';

import { useWatch } from 'react-hook-form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { authRoutes } from '@/lib/routes';

import { deleteAccountAction } from '../../lib/actions';
import { canSubmitAccountDeletion } from '../../lib/can-delete-account';
import { deleteAccountSchema } from '../../lib/schemas';

const EMPTY_VALUES = { confirmation: '', currentPassword: '' };

export const useDeleteAccountForm = (
    hasPassword: boolean,
    onDeleted: () => void,
) => {
    const router = useRouter();

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: deleteAccountAction,
            schema: deleteAccountSchema,
            defaultFormValues: EMPTY_VALUES,
        });

    const [confirmation, currentPassword] = useWatch({
        control: form.control,
        name: ['confirmation', 'currentPassword'],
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
        canSubmit: canSubmitAccountDeletion({
            confirmation,
            currentPassword: currentPassword ?? '',
            hasPassword,
        }),
        form,
        formRef,
        handleDeleteAccount: handleSubmit,
        pending,
        reset,
    };
};
