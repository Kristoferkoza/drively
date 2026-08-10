import {
    PanelLoading,
    SkeletonCards,
    SkeletonModuleHeader,
} from '@/components/ui/skeleton';

/**
 * The wait for this module, announced as "Wczytuję ustawienia szkoły".
 *
 * This module draws its own header and tabs inside the page, so both
 * disappear while it loads. The skeleton reserves their height.
 */
const Loading = () => (
    <PanelLoading label="Wczytuję ustawienia szkoły">
        <SkeletonModuleHeader tabs={8} />
        <SkeletonCards cards={6} />
    </PanelLoading>
);

export default Loading;
