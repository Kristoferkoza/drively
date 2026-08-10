import {
    PanelLoading,
    SkeletonCards,
    SkeletonModuleHeader,
    SkeletonRows,
} from '@/components/ui/skeleton';

/**
 * The wait for this module, announced as "Wczytuję opinie i zdawalność".
 *
 * This module draws its own header and tabs inside the page, so both
 * disappear while it loads. The skeleton reserves their height.
 */
const Loading = () => (
    <PanelLoading label="Wczytuję opinie i zdawalność">
        <SkeletonModuleHeader tabs={3} />
        <SkeletonCards />
        <SkeletonRows rows={6} />
    </PanelLoading>
);

export default Loading;
