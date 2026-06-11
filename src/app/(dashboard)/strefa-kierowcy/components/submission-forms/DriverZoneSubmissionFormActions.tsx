import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

interface DriverZoneSubmissionFormActionsProps {
    cancelHref: string;
    pending: boolean;
}

export const DriverZoneSubmissionFormActions = ({
    cancelHref,
    pending,
}: DriverZoneSubmissionFormActionsProps) => (
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button asChild variant="ghost">
            <Link href={cancelHref}>Anuluj</Link>
        </Button>
        <Button type="submit" disabled={pending}>
            Wyślij do weryfikacji
            {pending && <Spinner />}
        </Button>
    </div>
);
