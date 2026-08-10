import {
    PanelLoading,
    SkeletonModuleHeader,
    SkeletonRows,
} from '@/components/ui/skeleton';

/**
 * The wait for this module, announced as "Wczytuję listę kursantów".
 *
 * This module draws its own header and tabs inside the page, so both
 * disappear while it loads. The skeleton reserves their height.
 */
const Loading = () => (
    <PanelLoading label="Wczytuję listę kursantów">
        <SkeletonModuleHeader tabs={5} />
        <SkeletonRows />
    </PanelLoading>
);

export default Loading;
