import type { ComponentType } from 'react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { resolveDriverZoneReports } from '../../lib/actions';
import type { DriverZoneModerationAction } from '../../lib/schemas';

interface ReportModerationActionFormProps {
    postUuid: string;
    action: DriverZoneModerationAction;
    label: string;
    description: string;
    icon: ComponentType<{ className?: string }>;
    variant: 'default' | 'destructive';
}

export const ReportModerationActionForm = ({
    postUuid,
    action,
    label,
    description,
    icon: Icon,
    variant,
}: ReportModerationActionFormProps) => (
    <form
        action={resolveDriverZoneReports.bind(null, postUuid, action)}
        className="space-y-3 rounded-lg border p-4"
    >
        <div className="space-y-1">
            <p className="text-sm font-bold">{label}</p>
            <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        <div className="space-y-2">
            <Label htmlFor={`${postUuid}-${action}-note`}>
                Notatka moderatora
            </Label>
            <Textarea
                id={`${postUuid}-${action}-note`}
                name="note"
                maxLength={500}
                placeholder="Dodaj krótkie uzasadnienie decyzji."
            />
        </div>
        <Button
            type="submit"
            variant={variant}
            size="sm"
            className="w-full sm:w-auto"
        >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {label}
        </Button>
    </form>
);
