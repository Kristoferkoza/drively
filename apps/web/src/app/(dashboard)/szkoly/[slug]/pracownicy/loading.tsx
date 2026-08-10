import {
    PanelLoading,
    SkeletonModuleHeader,
    SkeletonRows,
} from '@/components/ui/skeleton';

/**
 * The wait for this module, announced as "Wczytuję zespół szkoły".
 *
 * This module draws its own header and tabs inside the page, so both
 * disappear while it loads. The skeleton reserves their height.
 */
const Loading = () => (
    <PanelLoading label="Wczytuję zespół szkoły">
        <SkeletonModuleHeader tabs={3} />
        <SkeletonRows />
    </PanelLoading>
);

export default Loading;
