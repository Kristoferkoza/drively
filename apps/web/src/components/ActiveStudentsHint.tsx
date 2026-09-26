import { InfoIcon } from 'lucide-react';

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

// Says who the instructor's "active students" are, the same definition as the student list.
export const ActiveStudentsHint = () => (
    <Tooltip>
        {/* The icon stays 16 px beside the count; the reach around it grows to a thumb. */}
        <TooltipTrigger
            className="relative inline-block align-middle after:absolute after:-inset-[14px] after:content-['']"
            aria-label="Kogo liczą aktywni kursanci"
        >
            <InfoIcon className="size-4 shrink-0" aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
            Kursanci z aktywnym kursem, których uczysz: przypisani do Ciebie na
            stałe i ci, z którymi jeździsz w zastępstwie. Ta sama liczba co na
            liście kursantów.
        </TooltipContent>
    </Tooltip>
);
