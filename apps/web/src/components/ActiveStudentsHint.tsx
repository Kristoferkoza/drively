import { InfoIcon } from 'lucide-react';

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

// Says who "Twoi kursanci" are: a manager sees the school's whole roster elsewhere.
export const ActiveStudentsHint = () => (
    <Tooltip>
        {/* The icon stays 16 px beside the count; the reach around it grows to a thumb. */}
        <TooltipTrigger
            className="relative inline-block align-middle after:absolute after:-inset-[14px] after:content-['']"
            aria-label="Kogo liczą Twoi kursanci"
        >
            <InfoIcon className="size-4 shrink-0" aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
            Twoi kursanci to kursanci z aktywnym kursem, których sam uczysz:
            przypisani do Ciebie na stałe i ci, z którymi jeździsz w
            zastępstwie. Kursanci innych instruktorów szkoły się tu nie liczą.
        </TooltipContent>
    </Tooltip>
);
