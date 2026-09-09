import { PanelLoading, SkeletonRows } from '@/components/ui/skeleton';

/** The header and tabs live in the layout, so the skeleton covers the content only. */
const Loading = () => (
    <PanelLoading label="Wczytuję wiadomości">
        <SkeletonRows />
    </PanelLoading>
);

export default Loading;
