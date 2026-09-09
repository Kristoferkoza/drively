import {
    PanelLoading,
    SkeletonCards,
    SkeletonRows,
} from '@/components/ui/skeleton';

/** The header and tabs live in the layout, so the skeleton covers the content only. */
const Loading = () => (
    <PanelLoading label="Wczytuję finanse szkoły">
        <SkeletonCards />
        <SkeletonRows rows={6} />
    </PanelLoading>
);

export default Loading;
