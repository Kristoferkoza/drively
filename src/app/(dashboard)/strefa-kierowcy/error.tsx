'use client';

import { RouteError } from '@/components/RouteError';

const DriverZoneError = ({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) => {
    return <RouteError error={error} reset={reset} />;
};

export default DriverZoneError;
