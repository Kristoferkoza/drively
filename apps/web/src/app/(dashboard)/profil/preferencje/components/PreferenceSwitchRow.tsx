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

            <div className="space-y-0.5">
                <Label
                    htmlFor={id}
                    className="cursor-pointer items-start text-sm font-bold max-sm:min-h-11"
                >
                    {title}
                </Label>
                <p className="text-muted-foreground text-sm">{description}</p>
            </div>
        </div>

        <Switch
            id={id}
            checked={checked}
            onCheckedChange={onToggle}
            disabled={disabled}
        />
    </div>
);
