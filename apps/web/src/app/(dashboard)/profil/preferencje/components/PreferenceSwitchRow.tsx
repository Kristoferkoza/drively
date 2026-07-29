import type { LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export const PreferenceSwitchRow = ({
    id,
    title,
    description,
    checked,
    onToggle,
    icon,
    iconColor = 'blue',
    disabled,
}: {
    id: string;
    title: string;
    description: string;
    checked: boolean;
    onToggle: () => void;
    icon?: LucideIcon;
    iconColor?: BgIconColor;
    disabled?: boolean;
}) => (
    <div className="bg-muted/50 rounded-md p-4">
        <div className="flex flex-1 items-center justify-between gap-4">
            <div className="flex items-start gap-3">
                {icon && (
                    <BgIcon
                        icon={icon}
                        color={iconColor}
                        size="default"
                        className="mt-0.5"
                    />
                )}

                <div className="space-y-0.5">
                    <Label
                        htmlFor={id}
                        className="cursor-pointer text-sm font-bold"
                    >
                        {title}
                    </Label>
                    <p className="text-muted-foreground text-sm">
                        {description}
                    </p>
                </div>
            </div>

            <Switch
                id={id}
                checked={checked}
                onCheckedChange={onToggle}
                disabled={disabled}
            />
        </div>
    </div>
);
