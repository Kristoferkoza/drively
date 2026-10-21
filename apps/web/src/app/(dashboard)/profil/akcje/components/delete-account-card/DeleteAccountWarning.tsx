import { AlertTriangle } from 'lucide-react';

import {
    AlertDialogDescription,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export const DeleteAccountWarning = () => (
    <AlertDialogHeader>
        <AlertDialogTitle>
            <AlertTriangle className="size-5" aria-hidden="true" />
            Czy na pewno chcesz usunąć konto?
        </AlertDialogTitle>
        <AlertDialogDescription>
            Usuniemy z konta Twoje dane osobowe i nie będzie można się nim
            zalogować. Ten adres e-mail będzie można później wykorzystać do
            założenia nowego konta. Szkoła zachowa dokumentację szkolenia, do
            której zobowiązuje ją prawo. Jeśli pracujesz w szkole jazdy, tracisz
            dostęp do jej panelu, a jeśli jesteś w niej ostatnią osobą z pełnym
            dostępem, najpierw nadaj go komuś innemu.
        </AlertDialogDescription>
    </AlertDialogHeader>
);
