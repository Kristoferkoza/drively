import * as Toolbar from '@radix-ui/react-toolbar';
import {
    ChevronFirst,
    ChevronLast,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

import { PaginationButton } from './PaginationButton';

interface PaginationNavigationProps {
    currentPage: number;
    totalPages: number;
    toFirstPage: () => void;
    toLastPage: () => void;
    toPrevPage: () => void;
    toNextPage: () => void;
}

export const PaginationNavigation = ({
    currentPage,
    totalPages,
    toFirstPage,
    toLastPage,
    toPrevPage,
    toNextPage,
}: PaginationNavigationProps) => {
    const isFirstPage = currentPage === 0;
    const isLastPage = currentPage === totalPages - 1;

    return (
        <Toolbar.Root
            className="flex items-center"
            aria-label="Nawigacja tabelki"
            loop={false}
        >
            {/* First/Prev Group */}
            <Toolbar.Button asChild>
                <PaginationButton
                    icon={ChevronFirst}
                    label="Przejdź do pierwszej strony"
                    onClick={toFirstPage}
                    disabled={isFirstPage}
                />
            </Toolbar.Button>
            <Toolbar.Button asChild>
                <PaginationButton
                    icon={ChevronLeft}
                    label="Przejdź do poprzedniej strony"
                    onClick={toPrevPage}
                    disabled={isFirstPage}
                />
            </Toolbar.Button>

            {/* Separator */}
            <Toolbar.Separator className="w-1" />

            {/* Next/Last Group */}
            <Toolbar.Button asChild>
                <PaginationButton
                    icon={ChevronRight}
                    label="Przejdź do następnej strony"
                    onClick={toNextPage}
                    disabled={isLastPage}
                />
            </Toolbar.Button>
            <Toolbar.Button asChild>
                <PaginationButton
                    icon={ChevronLast}
                    label="Przejdź do ostatniej strony"
                    onClick={toLastPage}
                    disabled={isLastPage}
                />
            </Toolbar.Button>
        </Toolbar.Root>
    );
};
