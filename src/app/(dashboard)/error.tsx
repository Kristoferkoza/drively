'use client';

import { RouteError } from '@/components/RouteError';

const DashboardError = ({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) => {
    return <RouteError error={error} reset={reset} />;
};

export default DashboardError;
