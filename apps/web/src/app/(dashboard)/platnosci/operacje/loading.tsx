import { RouteLoading } from '@/components/RouteLoading';

// The payments operations monitor aggregates checkouts, events, complaints,
// refunds and subscriptions, a heavy server summary that left the panel blank
// while it computed.
const Loading = () => <RouteLoading label="Wczytuję operacje płatności…" />;

export default Loading;
