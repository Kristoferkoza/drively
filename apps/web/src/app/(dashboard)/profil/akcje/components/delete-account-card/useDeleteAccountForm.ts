import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { authRoutes } from '@/lib/routes';

import { deleteAccountAction } from '../../lib/actions';
import {
    deleteAccountSchema,
    type DeleteAccountFormInput,
    type DeleteAccountPayload,
} from '../../lib/schemas';

export const useDeleteAccountForm = (onDeleted: () => void) => {
    const router = useRouter();

    const [pending, setPending] = useState(false);

    const form = useForm<DeleteAccountFormInput, unknown, DeleteAccountPayload>(
        {
            resolver: zodResolver(deleteAccountSchema),
            defaultValues: { confirmation: '', currentPassword: '' },
        },
    );

    const confirmation = useWatch({
        control: form.control,
        name: 'confirmation',
    });

    const reset = () => form.reset({ confirmation: '', currentPassword: '' });

    const handleDeleteAccount = form.handleSubmit(async (payload) => {
        try {
            setPending(true);

            await deleteAccountAction(payload);

            toast.success('Konto zostało usunięte');
            onDeleted();
            reset();

            router.replace(authRoutes.login.format());
            router.refresh();
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message);
            } else {
                toast.error('Nie udało się usunąć konta');
            }
        } finally {
            setPending(false);
        }
    });

    return {
        confirmation,
        form,
        handleDeleteAccount,
        pending,
        reset,
    };
};
