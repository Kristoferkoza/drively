'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface UseCloseDialogOnSuccessOptions {
    setOpen?: (open: boolean) => void;
    onSuccess?: () => void;
    refresh?: boolean;
}

export const useCloseDialogOnSuccess = ({
    setOpen,
    onSuccess,
    refresh = true,
}: UseCloseDialogOnSuccessOptions = {}) => {
    const router = useRouter();

    return useCallback(() => {
        onSuccess?.();
        setOpen?.(false);

        if (refresh) {
            router.refresh();
        }
    }, [onSuccess, refresh, router, setOpen]);
};
