import { PanelLoading, SkeletonRows } from '@/components/ui/skeleton';

/**
 * The wait for this module, announced as "Wczytuję wiadomości".
 *
 * The header and tabs of this module live in its layout, so they stay put
 * while the page loads and the skeleton covers the content only.
 */
const Loading = () => (
    <PanelLoading label="Wczytuję wiadomości">
        <SkeletonRows />
    </PanelLoading>
);

export default Loading;
