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
            Usuwamy z konta Twoje dane osobowe i nie będzie można się nim
            zalogować. Adres e-mail wraca do obiegu, więc później możesz założyć
            konto od nowa. Szkoła zachowa dokumentację szkolenia, do której
            zobowiązuje ją prawo.
        </AlertDialogDescription>
    </AlertDialogHeader>
);
