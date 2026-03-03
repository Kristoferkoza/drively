import type { Announcement } from '../lib/schemas';
import { AnnouncementItem } from './AnnouncementItem';

export const AnnouncementsList = ({
    items,
    moreCount,
}: {
    items: Announcement[];
    moreCount: number;
}) => {
    if (items.length === 0) {
        return (
            <p className="text-muted-foreground py-4 text-center text-sm">
                Brak ogłoszeń
            </p>
        );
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
