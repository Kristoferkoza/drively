import { useState, useTransition } from 'react';

import { postToApiRoute } from '@/lib/api-route-request';
import type { PaymentPromotionCodePreview } from '@/lib/payments/schemas';
import { webApiRoutes } from '@/lib/routes';

interface PreviewState {
    scope: string;
    preview: PaymentPromotionCodePreview | null;
    error: string;
}

// Scoped to the order it was checked for, so a changed order never shows an
// answer that was given for the previous one.
export const usePromotionCodePreview = (scope: string) => {
    const [isPreviewPending, startTransition] = useTransition();
    const [state, setState] = useState<PreviewState>({
        scope,
        preview: null,
        error: '',
    });
    const current = state.scope === scope ? state : null;

    const clearPromotionPreview = () =>
        setState({ scope, preview: null, error: '' });

    const previewPromotionCode = (
        order: Record<string, unknown>,
        code: string | undefined,
    ) => {
        const normalizedCode = code?.trim();
        if (!normalizedCode) return;

        clearPromotionPreview();
        startTransition(async () => {
            const result = await postToApiRoute<PaymentPromotionCodePreview>(
                webApiRoutes.previewPromotionCode.format(),
                { ...order, code: normalizedCode },
                'Nie udało się sprawdzić kodu promocyjnego. Spróbuj ponownie za chwilę.',
            );

            setState(
                result.ok
                    ? { scope, preview: result.data, error: '' }
                    : { scope, preview: null, error: result.message },
            );
        });
    };

    return {
        promotionPreview: current?.preview ?? null,
        promotionError: current?.error ?? '',
        isPreviewPending,
        clearPromotionPreview,
        previewPromotionCode,
    };
};
