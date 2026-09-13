import { RouteLoading } from '@/components/RouteLoading';

// The form column renders on the server before it can be typed into, and
// without this the whole screen stays blank until it arrives.
const AuthLoading = () => {
    return <RouteLoading label="Otwieramy formularz…" />;
};

export default AuthLoading;
