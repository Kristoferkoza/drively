import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { ToggleRowConfig } from '../lib/constants';
import type { NotificationPreferences } from '../lib/schemas';
import { PreferenceSwitchRow } from './PreferenceSwitchRow';

interface PreferenceCardProps {
    title: string;
    description: string;
    rows: ToggleRowConfig[];
    prefs: NotificationPreferences;
    onToggle: (key: keyof NotificationPreferences) => void;
    pendingKey: string | null;
}

/**
 * One preferences card (channels / types / UI). The three were byte-identical
 * apart from title, description and which rows they map, so they share this
 * component and pass those in.
 */
export const PreferenceCard = ({
    title,
    description,
    rows,
    prefs,
    onToggle,
    pendingKey,
}: PreferenceCardProps) => (
    <Card className="border-border">
        <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
            {rows.map((row) => (
                <PreferenceSwitchRow
                    key={row.key}
                    id={row.id}
                    title={row.title}
                    description={row.description}
                    checked={prefs[row.key]}
                    onToggle={() => onToggle(row.key)}
                    icon={row.icon}
                    iconColor={row.iconColor}
                    disabled={pendingKey === row.key}
                />
            ))}
        </CardContent>
    </Card>
);
