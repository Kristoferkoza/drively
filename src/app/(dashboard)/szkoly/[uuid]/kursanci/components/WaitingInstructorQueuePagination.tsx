'use client';

import { useTransition } from 'react';

import { Pagination } from '@/components/pagination';

interface WaitingInstructorQueuePaginationProps {
    totalCount: number;
}

export const WaitingInstructorQueuePagination = ({
    totalCount,
}: WaitingInstructorQueuePaginationProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <Pagination
            totalItems={totalCount}
            pending={pending}
            startTransition={startTransition}
        />
    );
};
