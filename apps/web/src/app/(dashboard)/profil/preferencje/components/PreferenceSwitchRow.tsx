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

            {/* Title and description share one label, so the whole text block
                toggles the switch and the 44 px floor covers text that is
                already there. Stretching a one-line title alone put 26 px
                between it and its description at 375 px and left the switch
                33 px below the title (QA-19). The switch keeps the title as its
                name through aria-labelledby; the description reaches assistive
                technology as a description, not as part of the name. */}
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
