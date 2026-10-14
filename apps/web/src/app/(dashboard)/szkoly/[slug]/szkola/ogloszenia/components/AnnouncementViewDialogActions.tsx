import { Pencil, Pin, PinOff, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';

export const AnnouncementViewDialogActions = ({
    pinned,
    onTogglePin,
    onEdit,
    onDelete,
}: {
    pinned: boolean;
    onTogglePin: () => void;
    onEdit: () => void;
    onDelete: () => void;
}) => (
    <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
        <div className="flex gap-2">
            <Button
                variant="outline"
                className="w-full sm:w-auto"
                size="sm"
                icon={pinned ? PinOff : Pin}
                onClick={onTogglePin}
            >
                {pinned ? 'Odepnij' : 'Przypnij'}
            </Button>

            <Button
                variant="outline"
                size="sm"
                icon={Pencil}
                onClick={onEdit}
                className="w-full sm:w-auto"
            >
                Edytuj
            </Button>
        </div>

        <Button
            variant="destructive-outline"
            size="sm"
            icon={Trash2}
            onClick={onDelete}
            className="w-full sm:w-auto"
        >
            Usuń
        </Button>
    </DialogFooter>
);
