import { RouteLoading } from '@/components/RouteLoading';

// School search fans out to listings, availability and the city map; on a slow
// link the results took seconds to arrive with nothing on screen meanwhile.
const Loading = () => <RouteLoading label="Szukamy szkół jazdy…" />;

export default Loading;
