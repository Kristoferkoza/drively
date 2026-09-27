import { useQuery } from '@tanstack/react-query';

import { Text } from '@/components/ui';
import { keys } from '@/lib/query/keys';

import { fetchCatalogAttribution } from './api';

/**
 * Names the source of the questions on every screen that shows them, with the backend's
 * sentence and catalogue version; nothing while loading or without a release.
 */
export function QuestionSourceNote() {
    const { data } = useQuery({
        queryKey: keys.theory.catalogAttribution,
        queryFn: fetchCatalogAttribution,
        staleTime: 24 * 60 * 60 * 1000,
    });

    if (!data) return null;

    return <Text className="text-caption text-muted-foreground">{data}</Text>;
}
