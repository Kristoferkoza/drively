import {
    PanelLoading,
    SkeletonCards,
    SkeletonRows,
} from '@/components/ui/skeleton';

/**
 * The wait for this module, announced as "Wczytuję opinie i zdawalność".
 *
 * The header and tabs of this module live in its layout, so they stay put
 * while the page loads and the skeleton covers the content only.
 */
const Loading = () => (
    <PanelLoading label="Wczytuję opinie i zdawalność">
        <SkeletonCards />
        <SkeletonRows rows={6} />
    </PanelLoading>
);

export default Loading;
