import type { DriverZoneTopicDefinition } from '../lib/utils';
import { DriverZoneTopicCard } from './DriverZoneTopicCard';

interface DriverZoneTopicGridProps {
    topics: DriverZoneTopicDefinition[];
}

export const DriverZoneTopicGrid = ({ topics }: DriverZoneTopicGridProps) => (
    <section className="space-y-4">
        <div className="space-y-1">
            <h2 className="text-xl font-bold">Tematyczne przewodniki</h2>
            <p className="text-muted-foreground max-w-3xl text-sm">
                Szybkie ścieżki dla najczęstszych momentów w nauce jazdy i
                pierwszych krokach zawodowych kierowcy.
            </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
            {topics.map((topic) => (
                <DriverZoneTopicCard key={topic.id} topic={topic} />
            ))}
        </div>
    </section>
);
