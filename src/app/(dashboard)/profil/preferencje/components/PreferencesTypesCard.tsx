import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { TYPE_ROWS } from '../lib/constants';
import type { NotificationPreferences } from '../lib/schemas';
import { PreferenceSwitchRow } from './PreferenceSwitchRow';

export const PreferencesTypesCard = ({
    prefs,
    onToggle,
    pendingKey,
}: {
    prefs: NotificationPreferences;
    onToggle: (key: keyof NotificationPreferences) => void;
    pendingKey: string | null;
}) => (
    <Card className="border-border shadow-sm">
        <CardHeader>
            <CardTitle className="text-lg">Rodzaje powiadomień</CardTitle>
            <CardDescription>
                Wybierz o czym chcesz być informowany
            </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
            {TYPE_ROWS.map((row) => (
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
