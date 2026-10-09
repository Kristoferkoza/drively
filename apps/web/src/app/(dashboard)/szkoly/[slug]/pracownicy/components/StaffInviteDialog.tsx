'use client';

import { UserPlus } from 'lucide-react';

import { SchoolCodeDisplay } from '@/components/school-code/SchoolCodeDisplay';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

// A person joins with the school code, so inviting means handing it over; the
// request then waits on the "Zgłoszenia" tab.
export const StaffInviteDialog = ({ joinCode }: { joinCode: string }) => (
    <Dialog>
        <DialogTrigger asChild>
            <Button icon={UserPlus}>Zaproś pracownika</Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Zaproś pracownika</DialogTitle>
                <DialogDescription>
                    Przekaż kod osobie, która ma dołączyć do zespołu. Po
                    wpisaniu kodu jej zgłoszenie pojawi się na zakładce
                    Zgłoszenia, gdzie nadasz jej uprawnienia.
                </DialogDescription>
            </DialogHeader>
            <SchoolCodeDisplay schoolCode={joinCode} />
        </DialogContent>
    </Dialog>
);
