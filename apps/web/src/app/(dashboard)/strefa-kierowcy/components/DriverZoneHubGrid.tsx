import type { DriverZoneSectionDefinition } from '../lib/utils';
import { DriverZoneHubCard } from './DriverZoneHubCard';

interface DriverZoneHubGridProps {
    sections: DriverZoneSectionDefinition[];
}

export const DriverZoneHubGrid = ({ sections }: DriverZoneHubGridProps) => (
    <div className="grid gap-4 lg:grid-cols-3">
        {sections.map((section) => (
            <DriverZoneHubCard key={section.kind} section={section} />
        ))}
    </div>
);
