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
            Konto zostanie dezaktywowane i nie będzie można używać go do
            logowania. Dane pozostają w systemie do czasu wdrożenia osobnego
            procesu trwałego usuwania.
        </AlertDialogDescription>
    </AlertDialogHeader>
);
