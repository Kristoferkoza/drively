'use client';

import { useTransition } from 'react';

import { Pagination } from '@/components/pagination';

interface DriverZonePaginationProps {
    totalItems: number;
}

export const DriverZonePagination = ({
    totalItems,
}: DriverZonePaginationProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <Pagination
            totalItems={totalItems}
            pending={pending}
            startTransition={startTransition}
        />
    );
};
