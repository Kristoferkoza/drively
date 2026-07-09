'use client';

import { PaymentCheckoutButton } from '@/components/payments/PaymentCheckoutButton';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

interface MaterialCheckoutDialogProps {
    postUuid: string;
    title: string;
    priceSummary: string | null;
    hasAccess: boolean;
    className?: string;
}

export const MaterialCheckoutDialog = ({
    postUuid,
    title,
    priceSummary,
    hasAccess,
    className,
}: MaterialCheckoutDialogProps) => {
    if (hasAccess) return null;

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={className}
                >
                    Kup
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        {priceSummary
                            ? `Cena: ${priceSummary}`
                            : 'Dokończ zakup materiału przez Drivingo.'}
                    </DialogDescription>
                </DialogHeader>
                <PaymentCheckoutButton
                    sourceType="driver_zone_material"
                    sourceUuid={postUuid}
                >
                    Kup przez Drivingo
                </PaymentCheckoutButton>
            </DialogContent>
        </Dialog>
    );
};
