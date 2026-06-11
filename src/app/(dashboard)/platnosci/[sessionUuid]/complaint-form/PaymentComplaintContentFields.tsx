import type { Dispatch, SetStateAction } from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface PaymentComplaintContentFieldsProps {
    subject: string;
    message: string;
    setSubject: Dispatch<SetStateAction<string>>;
    setMessage: Dispatch<SetStateAction<string>>;
    clearError: () => void;
}

export const PaymentComplaintContentFields = ({
    subject,
    message,
    setSubject,
    setMessage,
    clearError,
}: PaymentComplaintContentFieldsProps) => (
    <>
        <div className="space-y-2">
            <Label htmlFor="payment-complaint-subject">Temat</Label>
            <Input
                id="payment-complaint-subject"
                maxLength={160}
                value={subject}
                onChange={(event) => {
                    setSubject(event.target.value);
                    clearError();
                }}
                placeholder="Np. Brak dostępu po opłaceniu"
                required
            />
        </div>
        <div className="space-y-2">
            <Label htmlFor="payment-complaint-message">Opis sprawy</Label>
            <Textarea
                id="payment-complaint-message"
                minLength={20}
                maxLength={4000}
                value={message}
                onChange={(event) => {
                    setMessage(event.target.value);
                    clearError();
                }}
                placeholder="Opisz, co się stało, jakiej płatności dotyczy zgłoszenie i jakiej reakcji oczekujesz."
                required
            />
        </div>
    </>
);
