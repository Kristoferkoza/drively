import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PanelLoading, Skeleton } from '@/components/ui/skeleton';

// Analytics is not a table and not a grid of tiles, which is what the shared
// shapes draw. It is a tall stack of bordered report sections, so its skeleton
// is that stack: the generic version covered only the top of a 929-node page
// and left the rest to appear from nothing. No module header, because this
// route has no tabs and the page title lives above the loading boundary.
const ReportSection = () => (
    <Card>
        <CardHeader>
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-3 w-full max-w-2xl" />
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
        </CardContent>
    </Card>
);

const Loading = () => (
    <PanelLoading label="Wczytuję analitykę i raporty">
        {Array.from({ length: 6 }, (_, index) => (
            <ReportSection key={index} />
        ))}
    </PanelLoading>
);

export default Loading;
