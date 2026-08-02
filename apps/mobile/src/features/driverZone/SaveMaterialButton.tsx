import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui';

import { saveMaterial, unsaveMaterial } from './api';

/**
 * Save a material for later, or take it off the list (L26-MOB-E01).
 *
 * The button follows the server, not the tap: `isSaved` comes from the refetched
 * post, so a failed request leaves the reader looking at the truth instead of an
 * optimistic bookmark that is not there. Saving is a one-tap action nobody
 * repeats in a hurry, and the round trip is one request.
 */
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
                queryKey: ['driver-zone-post', postUuid],
            });
            void queryClient.invalidateQueries({
                queryKey: ['driver-zone-saved-materials'],
            });
            void queryClient.invalidateQueries({
                queryKey: ['driver-zone-posts'],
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
