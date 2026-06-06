import { EmptyState } from '@/components/EmptyState';
import { BgIcon } from '@/components/BgIcon';

import type { DriverZonePost } from '../lib/schemas';
import type { DriverZoneSectionDefinition } from '../lib/utils';
import { DriverZonePostCard } from './DriverZonePostCard';

interface DriverZoneSectionProps {
    section: DriverZoneSectionDefinition;
    posts: DriverZonePost[];
}

export const DriverZoneSection = ({
    section,
    posts,
}: DriverZoneSectionProps) => (
    <section className="space-y-4">
        <div className="flex items-start gap-3">
            <BgIcon icon={section.icon} color={section.color} />
            <div className="space-y-1">
                <h2 className="text-xl font-bold">{section.title}</h2>
                <p className="text-muted-foreground max-w-3xl text-sm">
                    {section.description}
                </p>
            </div>
        </div>

        {posts.length > 0 ? (
            <div className="grid gap-4 lg:grid-cols-2">
                {posts.map((post) => (
                    <DriverZonePostCard key={post.uuid} post={post} />
                ))}
            </div>
        ) : (
            <EmptyState
                title="Brak opublikowanych treści"
                description="Po akceptacji przez moderację nowe treści pojawią się w tej sekcji."
                icon={section.icon}
                variant="compact"
            />
        )}
    </section>
);
