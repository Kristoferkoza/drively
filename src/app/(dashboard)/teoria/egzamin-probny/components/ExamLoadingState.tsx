import { Loader2 } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';

export const ExamLoadingState = () => (
    <div
        className="bg-card border-border flex items-center gap-3 rounded-md border p-4 shadow-sm"
        aria-busy="true"
        aria-live="polite"
    >
        <BgIcon
            icon={Loader2}
            color="blue"
            size="xl"
            iconClassName="animate-spin"
        />

        <div>
            <p className="font-bold">Przygotowuję egzamin</p>

            <p className="text-sm text-gray-600">
                Ładowanie pytań i konfiguracja sesji...
            </p>
        </div>
    </div>
);
