import type { UseFormRegisterReturn } from 'react-hook-form';

import { PaymentPromotionCodePreviewCard } from '@/components/payments/PaymentPromotionCodePreviewCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import type { PaymentPromotionCodePreview } from '@/lib/payments/schemas';

interface CoursePromotionCodeCardProps {
    promotionCodeField: UseFormRegisterReturn<'promotionCode'>;
    promotionPreview: PaymentPromotionCodePreview | null;
    promotionError: string;
    isPreviewPending: boolean;
    isPreviewDisabled: boolean;
    onPreview: () => void;
}

export const CoursePromotionCodeCard = ({
    promotionCodeField,
    promotionPreview,
    promotionError,
    isPreviewPending,
    isPreviewDisabled,
    onPreview,
}: CoursePromotionCodeCardProps) => {
    return (
        <div className="rounded-lg border p-4">
            <div className="space-y-1">
                <Label htmlFor="course-promotion-code" className="font-normal">
                    Kod promocyjny
                </Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                        id="course-promotion-code"
                        placeholder="np. KURS-TEORIA7"
                        maxLength={40}
                        {...promotionCodeField}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        className="w-full sm:w-auto"
                        disabled={isPreviewDisabled}
                        onClick={onPreview}
                    >
                        {isPreviewPending ? 'Sprawdzam...' : 'Sprawdź'}
                    </Button>
                </div>
                <p className="text-muted-foreground text-xs">
                    Kod może obniżyć cenę kursu albo dodać bonusowy dostęp, na
                    przykład tydzień teorii.
                </p>
                {promotionPreview && (
                    <PaymentPromotionCodePreviewCard
                        preview={promotionPreview}
                    />
                )}
                {promotionError && (
                    <p className="text-danger-text text-sm font-bold">
                        {promotionError}
                    </p>
                )}
            </div>
        </div>
    );
};
