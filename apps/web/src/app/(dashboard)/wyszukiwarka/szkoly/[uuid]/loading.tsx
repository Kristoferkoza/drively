import { RouteLoading } from '@/components/RouteLoading';

// without its own boundary, this route and its /opinie child
// inherited the list's "Szukamy szkół jazdy…" label, which names a search
// that already ended the moment a kursant opened one specific school.
const Loading = () => <RouteLoading label="Wczytuję profil szkoły…" />;

export default Loading;
