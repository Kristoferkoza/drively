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
    onTogglePin(): void;
    onEdit(): void;
    onDelete(): void;
}) => (
    <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
        <div className="flex gap-2">
            <Button
                variant="outline"
                className="w-full sm:w-auto"
                size="sm"
                onClick={onTogglePin}
            >
                {pinned ? (
                    <>
                        <PinOff
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Odepnij
                    </>
                ) : (
                    <>
                        <Pin className="size-4 shrink-0" aria-hidden="true" />
                        Przypnij
                    </>
                )}
            </Button>

            <Button
                variant="outline"
                size="sm"
                onClick={onEdit}
                className="w-full sm:w-auto"
            >
                <Pencil className="size-4 shrink-0" aria-hidden="true" />
                Edytuj
            </Button>
        </div>

        <Button
            variant="destructive"
            size="sm"
            onClick={onDelete}
            className="w-full sm:w-auto"
        >
            <Trash2 className="size-4 shrink-0" aria-hidden="true" />
            Usuń
        </Button>
    </DialogFooter>
);
