import type { ComponentType } from 'react';

import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { resolveDriverZoneSubmission } from '../../lib/actions';
import type {
    DriverZoneSubmissionModerationAction,
    DriverZoneSubmissionRejectionReason,
} from '../../lib/schemas';

interface SubmissionModerationActionFormProps {
    postUuid: string;
    action: DriverZoneSubmissionModerationAction;
    label: string;
    description: string;
    icon: ComponentType<{ className?: string }>;
    variant: 'default' | 'destructive' | 'outline';
    requiresRejectionReason?: boolean;
    requiresNote?: boolean;
}

const REJECTION_REASON_OPTIONS: Array<{
    value: DriverZoneSubmissionRejectionReason;
    label: string;
}> = [
    { value: 'SPAM', label: 'Spam' },
    { value: 'LOW_QUALITY', label: 'Niska jakość' },
    { value: 'WRONG_CATEGORY', label: 'Błędna kategoria' },
    { value: 'UNCLEAR_OFFER', label: 'Niejasna oferta' },
    { value: 'RULES_VIOLATION', label: 'Naruszenie regulaminu' },
    { value: 'MISSING_AUTHOR_DATA', label: 'Brak danych autora' },
    { value: 'OTHER', label: 'Inny powód' },
];

export const SubmissionModerationActionForm = ({
    postUuid,
    action,
    label,
    description,
    icon: Icon,
    variant,
    requiresRejectionReason = false,
    requiresNote = false,
}: SubmissionModerationActionFormProps) => (
    <form
        action={resolveDriverZoneSubmission.bind(null, postUuid, action)}
        className="space-y-3 rounded-lg border p-4"
    >
        <div className="space-y-1">
            <p className="text-sm font-bold">{label}</p>
            <p className="text-muted-foreground text-sm">{description}</p>
        </div>

        {requiresRejectionReason && (
            <SingleSelect
                id={`${postUuid}-${action}-rejection-reason`}
                name="rejectionReason"
                label="Powód odrzucenia"
                placeholder="Wybierz powód"
                options={REJECTION_REASON_OPTIONS}
                defaultValue=""
                showClearOption={false}
                required
            />
        )}

        <div className="space-y-2">
            <Label htmlFor={`${postUuid}-${action}-note`}>
                Notatka moderatora
            </Label>
            <Textarea
                id={`${postUuid}-${action}-note`}
                name="note"
                maxLength={500}
                placeholder={
                    requiresNote
                        ? 'Wypisz konkretnie, co autor powinien poprawić.'
                        : 'Dodaj krótkie uzasadnienie decyzji.'
                }
                required={requiresNote}
            />
        </div>

        <Button type="submit" variant={variant} size="sm">
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {label}
        </Button>
    </form>
);
