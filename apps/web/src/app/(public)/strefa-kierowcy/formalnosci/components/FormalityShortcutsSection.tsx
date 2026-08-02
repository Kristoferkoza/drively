import { DriverZoneGuideCard } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneGuideCard';

import type { FormalityShortcut } from './formalityGuideData';

interface FormalityShortcutsSectionProps {
    shortcuts: FormalityShortcut[];
}

export const FormalityShortcutsSection = ({
    shortcuts,
}: FormalityShortcutsSectionProps) => (
    <section className="space-y-4">
        <div className="space-y-1">
            <h2 className="text-xl font-bold">Kroki formalne</h2>
            <p className="text-muted-foreground max-w-3xl text-sm">
                Każda karta prowadzi do list Strefy kierowcy z gotowym filtrem,
                więc możesz od razu przejść do szczegółowych wpisów.
            </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
            {shortcuts.map((shortcut) => (
                <DriverZoneGuideCard
                    key={shortcut.title}
                    title={shortcut.title}
                    description={shortcut.description}
                    href={shortcut.href}
                    icon={shortcut.icon}
                    color={shortcut.color}
                    badge={shortcut.badge}
                />
            ))}
        </div>
    </section>
);
