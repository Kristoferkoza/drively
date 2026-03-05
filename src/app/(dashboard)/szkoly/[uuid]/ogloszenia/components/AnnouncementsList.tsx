import type { Announcement } from '../lib/schemas';
import { AnnouncementsListItem } from './AnnouncementsListItem';

export const AnnouncementsList = ({
    items,
    onSelect,
}: {
    items: Announcement[];
    onSelect(uuid: string): void;
}) => {
    if (items.length === 0) {
        return (
            <p className="text-muted-foreground py-10 text-center text-sm">
                Brak ogłoszeń
            </p>
        );
    }

    return (
        <div className="space-y-3">
            {items.map((a) => (
                <AnnouncementsListItem
                    key={a.uuid}
                    item={a}
                    onClick={() => onSelect(a.uuid)}
                />
            ))}
        </div>
    );
};
