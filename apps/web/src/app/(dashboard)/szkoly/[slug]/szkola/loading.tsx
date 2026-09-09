import {
    PanelLoading,
    SkeletonCards,
    SkeletonModuleHeader,
} from '@/components/ui/skeleton';

/** This module draws its own header and tabs in the page, so the skeleton reserves their height. */
const Loading = () => (
    <PanelLoading label="Wczytuję ustawienia szkoły">
        <SkeletonModuleHeader tabs={8} />
        <SkeletonCards cards={6} />
    </PanelLoading>
);

export default Loading;
