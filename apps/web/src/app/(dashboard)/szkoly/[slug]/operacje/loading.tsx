import { PanelLoading, SkeletonRows } from '@/components/ui/skeleton';

/** The header and tabs live in the layout, so the skeleton covers the content only. */
const Loading = () => (
    <PanelLoading label="Wczytuję sprawy do reakcji">
        <SkeletonRows />
    </PanelLoading>
);

export default Loading;
