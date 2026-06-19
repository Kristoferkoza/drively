import { EmptyState } from '@/components/EmptyState';

import type { AnnouncementPreviewItem } from '../../ogloszenia/lib/preview-schemas';
import { AnnouncementItem } from './AnnouncementItem';

export const AnnouncementsList = ({
    items,
    moreCount,
}: {
    items: AnnouncementPreviewItem[];
    moreCount: number;
}) => {
    if (items.length === 0) {
        return <EmptyState title="Brak ogłoszeń" variant="inline" />;
    }

    return (
        <div className="space-y-3">
            {items.map((a) => (
                <AnnouncementItem key={a.uuid} item={a} />
            ))}

            {moreCount > 0 && (
                <p className="text-primary mt-1 text-center text-sm font-bold">
                    +{moreCount} więcej
                </p>
            )}
        </div>
    );
};
