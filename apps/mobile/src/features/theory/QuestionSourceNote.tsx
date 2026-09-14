import { useQuery } from '@tanstack/react-query';

import { Text } from '@/components/ui';
import { keys } from '@/lib/query/keys';

import { fetchCatalogAttribution } from './api';

/**
 * Names the source of the questions on every screen that shows them (LEGAL-06).
 *
 * The sentence and the catalogue version come from the backend, the same ones
 * the web renders. Renders nothing while it is loading or when no release is
 * published, because a half-written attribution is worse than none.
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
