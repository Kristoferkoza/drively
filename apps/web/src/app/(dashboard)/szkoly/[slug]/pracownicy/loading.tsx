import {
    PanelLoading,
    SkeletonModuleHeader,
    SkeletonRows,
} from '@/components/ui/skeleton';

/** This module draws its own header and tabs in the page, so the skeleton reserves their height. */
const Loading = () => (
    <PanelLoading label="Wczytuję zespół szkoły">
        <SkeletonModuleHeader tabs={3} />
        <SkeletonRows />
    </PanelLoading>
);

export default Loading;
