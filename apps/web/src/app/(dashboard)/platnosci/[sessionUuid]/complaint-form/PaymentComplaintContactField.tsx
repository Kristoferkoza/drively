import type { Dispatch, SetStateAction } from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface PaymentComplaintContactFieldProps {
    contactEmail: string;
    setContactEmail: Dispatch<SetStateAction<string>>;
    clearError: () => void;
}

export const PaymentComplaintContactField = ({
    contactEmail,
    setContactEmail,
    clearError,
}: PaymentComplaintContactFieldProps) => (
    <div className="space-y-2">
        <Label htmlFor="payment-complaint-email">
            E-mail kontaktowy (opcjonalnie)
        </Label>
        <Input
            id="payment-complaint-email"
            type="email"
            value={contactEmail}
            onChange={(event) => {
                setContactEmail(event.target.value);
                clearError();
            }}
            placeholder="Gdy odpowiedź ma trafić na inny adres"
        />
    </div>
);
