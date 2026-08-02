import { BgIcon } from '@/components/BgIcon';
import { EmptyState } from '@/components/EmptyState';

import type { DriverZonePost } from '../lib/schemas';
import type { DriverZoneSectionDefinition } from '../lib/utils';
import { DriverZonePostCard } from './DriverZonePostCard';

interface DriverZoneSectionProps {
    section: DriverZoneSectionDefinition;
    posts: DriverZonePost[];
    showHeader?: boolean;
    emptyTitle?: string;
    emptyDescription?: string;
    showPersonalActions?: boolean;
}

export const DriverZoneSection = ({
    section,
    posts,
    showHeader = true,
    emptyTitle = section.emptyTitle,
    emptyDescription = section.emptyDescription,
    showPersonalActions,
}: DriverZoneSectionProps) => (
    <section className="space-y-4">
        {showHeader && (
            <div className="flex items-start gap-3">
                <BgIcon icon={section.icon} color={section.color} />
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">{section.title}</h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        {section.description}
                    </p>
                </div>
            </div>
        )}

        {posts.length > 0 ? (
            <div className="grid gap-4 lg:grid-cols-2">
                {posts.map((post) => (
                    <DriverZonePostCard
                        key={post.uuid}
                        post={post}
                        showPersonalActions={showPersonalActions}
                    />
                ))}
            </div>
        ) : (
            <EmptyState
                title={emptyTitle}
                description={emptyDescription}
                icon={section.icon}
                variant="compact"
            />
        )}
    </section>
);
