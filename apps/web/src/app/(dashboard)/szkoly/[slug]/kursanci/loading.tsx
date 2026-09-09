import {
    PanelLoading,
    SkeletonModuleHeader,
    SkeletonRows,
} from '@/components/ui/skeleton';

/** This module draws its own header and tabs in the page, so the skeleton reserves their height. */
const Loading = () => (
    <PanelLoading label="Wczytuję listę kursantów">
        <SkeletonModuleHeader tabs={5} />
        <SkeletonRows />
    </PanelLoading>
);

export default Loading;
