import { RouteLoading } from '@/components/RouteLoading';

// The global calendar streams a whole week of lessons and events, one of the
// slowest server fetches on a throttled connection; without this the content
// area stayed blank until it all arrived.
const Loading = () => (
    <RouteLoading label="Wczytuję kalendarz jazd i terminów…" />
);

export default Loading;
