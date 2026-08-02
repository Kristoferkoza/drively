import { DriverZoneGuideCard } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneGuideCard';

import type { ExamShortcut } from './examGuideData';

interface ExamShortcutsSectionProps {
    shortcuts: ExamShortcut[];
}

export const ExamShortcutsSection = ({
    shortcuts,
}: ExamShortcutsSectionProps) => (
    <section className="space-y-4">
        <div className="space-y-1">
            <h2 className="text-xl font-bold">Wybierz obszar</h2>
            <p className="text-muted-foreground max-w-3xl text-sm">
                Przejdź od razu do materiałów związanych z teorią, praktyką,
                checklistami albo kolejnymi krokami po ogłoszeniu wyniku.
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
