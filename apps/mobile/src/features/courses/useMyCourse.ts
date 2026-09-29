import { useQuery } from '@tanstack/react-query';

import { keys } from '@/lib/query/keys';

import { fetchMyCourse } from './api';

// Every course screen reads the course under this one key, so moving between them is free.
export const useMyCourse = (uuid: string) =>
    useQuery({
        queryKey: keys.courses.detail(uuid),
        queryFn: () => fetchMyCourse(uuid),
        enabled: Boolean(uuid),
    });
