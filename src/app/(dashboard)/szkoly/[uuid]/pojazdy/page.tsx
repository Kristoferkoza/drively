import { VehiclesView } from './components/VehiclesView';

export default async function VehiclesPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    const canManageVehicles = true;

    return (
        <VehiclesView schoolUuid={uuid} canManageVehicles={canManageVehicles} />
    );
}
