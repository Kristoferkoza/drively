import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export const AnnouncementDeleteDialog = ({
    open,
    onOpenChange,
    onConfirm,
}: {
    open: boolean;
    onOpenChange(open: boolean): void;
    onConfirm(): void;
}) => {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Usuń ogłoszenie</AlertDialogTitle>
                    <AlertDialogDescription>
                        Czy na pewno chcesz usunąć to ogłoszenie? Tej operacji
                        nie można cofnąć.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Anuluj</AlertDialogCancel>
                    <AlertDialogAction onClick={onConfirm}>
                        Usuń
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
