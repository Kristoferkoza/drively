import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui';
import { keys } from '@/lib/query/keys';

import { saveMaterial, unsaveMaterial } from './api';

// The button follows the server, not the tap: `isSaved` comes from the
// refetched post, so a failed request leaves the reader looking at the truth
// rather than a bookmark that is not there.
export function SaveMaterialButton({
    postUuid,
    isSaved,
}: {
    postUuid: string;
    isSaved: boolean;
}) {
    const queryClient = useQueryClient();

    const toggle = useMutation({
        mutationFn: () =>
            isSaved ? unsaveMaterial(postUuid) : saveMaterial(postUuid),
        onSuccess: () => {
            // The article itself and both lists that can show the same entry.
            void queryClient.invalidateQueries({
                queryKey: keys.driverZone.post(postUuid),
            });
            void queryClient.invalidateQueries({
                queryKey: keys.driverZone.savedMaterials,
            });
            void queryClient.invalidateQueries({
                queryKey: keys.driverZone.postsAll,
            });
        },
    });

    return (
        <Button
            variant={isSaved ? 'secondary' : 'outline'}
            loading={toggle.isPending}
            onPress={() => toggle.mutate()}
            accessibilityLabel={
                isSaved ? 'Usuń z zapisanych' : 'Zapisz na później'
            }
        >
            {isSaved ? 'Zapisane' : 'Zapisz na później'}
        </Button>
    );
}
