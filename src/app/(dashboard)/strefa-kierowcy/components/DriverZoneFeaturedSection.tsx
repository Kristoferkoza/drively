import { Star } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';

import type { DriverZonePost } from '../lib/schemas';
import { DriverZonePostCard } from './DriverZonePostCard';

interface DriverZoneFeaturedSectionProps {
    posts: DriverZonePost[];
}

export const DriverZoneFeaturedSection = ({
    posts,
}: DriverZoneFeaturedSectionProps) => {
    if (posts.length === 0) return null;

    return (
        <section className="space-y-4">
            <div className="flex items-start gap-3">
                <BgIcon icon={Star} color="yellow" />
                <div className="space-y-1">
                    <h2 className="text-xl font-bold text-balance">
                        Wyróżnione przez Drivingo
                    </h2>
                    <p className="text-muted-foreground text-sm text-balance">
                        Najważniejsze materiały, aktualności i oferty wybrane do
                        szybkiego wejścia ze strony głównej Strefy kierowcy.
                    </p>
                </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
                {posts.map((post) => (
                    <DriverZonePostCard key={post.uuid} post={post} />
                ))}
            </div>
        </section>
    );
};
