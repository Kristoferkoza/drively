import { DriverZoneGuideCard } from '../../components/DriverZoneGuideCard';
import type { AfterPassingShortcut } from './afterPassingGuideData';

interface AfterPassingShortcutsSectionProps {
    shortcuts: AfterPassingShortcut[];
}

export const AfterPassingShortcutsSection = ({
    shortcuts,
}: AfterPassingShortcutsSectionProps) => (
    <section className="space-y-4">
        <div className="space-y-1">
            <h2 className="text-xl font-bold">Pierwsze kroki</h2>
            <p className="text-muted-foreground max-w-3xl text-sm">
                Widok zbiera najważniejsze tematy po egzaminie i kieruje do list
                materiałów z gotowymi filtrami.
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
