import { useState, useTransition } from 'react';

import type { PaymentPromotionCodePreview } from '@/lib/payments/schemas';
import { webApiRoutes } from '@/lib/routes';

interface UseCoursePromotionPreviewParams {
    courseUuid: string;
    totalPrice: number;
}

export const useCoursePromotionPreview = ({
    courseUuid,
    totalPrice,
}: UseCoursePromotionPreviewParams) => {
    const [isPreviewPending, startPreviewTransition] = useTransition();
    const [promotionPreview, setPromotionPreview] =
        useState<PaymentPromotionCodePreview | null>(null);
    const [promotionError, setPromotionError] = useState('');

    const clearPromotionPreview = () => {
        setPromotionPreview(null);
        setPromotionError('');
    };

    const previewPromotionCode = (code: string | undefined) => {
        const normalizedCode = code?.trim();
        if (!normalizedCode) return;

        clearPromotionPreview();
        startPreviewTransition(async () => {
            const response = await fetch(
                webApiRoutes.previewPromotionCode.format(),
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        code: normalizedCode,
                        sourceType: 'course_enrollment',
                        sourceUuid: courseUuid,
                        amount: totalPrice,
                    }),
                },
            );

            const data = await response.json().catch(() => null);
            if (!response.ok) {
                setPromotionError(
                    data?.message ||
                        'Nie udało się sprawdzić kodu promocyjnego.',
                );
                return;
            }

            setPromotionPreview(data as PaymentPromotionCodePreview);
        });
    };

    return {
        promotionPreview,
        promotionError,
        isPreviewPending,
        clearPromotionPreview,
        previewPromotionCode,
    };
};
