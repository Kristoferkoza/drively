import type { LucideIcon } from 'lucide-react';

import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export const PreferenceSwitchRow = ({
    id,
    title,
    description,
    checked,
    onToggle,
    icon: Icon,
    disabled,
}: {
    id: string;
    title: string;
    description: string;
    checked: boolean;
    onToggle: () => void;
    icon?: LucideIcon;
    disabled?: boolean;
}) => (
    <div className="flex items-center justify-between gap-4 py-3">
        <div className="flex items-start gap-3">
            {Icon && (
                <Icon
                    className="text-muted-foreground mt-0.5 size-5 shrink-0"
                    aria-hidden="true"
                />
            )}

            {/* Title and description share one label, so the whole text toggles the switch and the
                44 px floor covers text already there. The switch is named by the title
                (aria-labelledby); the description stays a description. */}
            <Label
                htmlFor={id}
                className="cursor-pointer flex-col items-start gap-0.5 text-sm max-sm:min-h-11"
            >
                <span id={`${id}-title`}>{title}</span>
                <span
                    id={`${id}-description`}
                    className="text-muted-foreground font-normal"
                >
                    {description}
                </span>
            </Label>
        </div>

        <Switch
            id={id}
            aria-labelledby={`${id}-title`}
            aria-describedby={`${id}-description`}
            checked={checked}
            onCheckedChange={onToggle}
            disabled={disabled}
        />
    </div>
);
