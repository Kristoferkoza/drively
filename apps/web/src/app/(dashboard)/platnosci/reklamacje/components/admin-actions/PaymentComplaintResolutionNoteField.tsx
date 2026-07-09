import type { Dispatch, SetStateAction } from 'react';

import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface PaymentComplaintResolutionNoteFieldProps {
    complaintUuid: string;
    resolutionNote: string;
    setResolutionNote: Dispatch<SetStateAction<string>>;
    clearError: () => void;
}

export const PaymentComplaintResolutionNoteField = ({
    complaintUuid,
    resolutionNote,
    setResolutionNote,
    clearError,
}: PaymentComplaintResolutionNoteFieldProps) => (
    <div className="space-y-2 md:col-span-2">
        <Label htmlFor={`payment-complaint-note-${complaintUuid}`}>
            Notatka decyzji
        </Label>
        <Textarea
            id={`payment-complaint-note-${complaintUuid}`}
            maxLength={4000}
            value={resolutionNote}
            onChange={(event) => {
                setResolutionNote(event.target.value);
                clearError();
            }}
            placeholder="Krótko opisz decyzję zespołu obsługi albo dalsze kroki."
        />
    </div>
);
