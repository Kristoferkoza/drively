import { StaffView } from './components/StaffView';

export default async function StaffPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    const canManageStaff = true;

    return (
        <StaffView schoolUuid={uuid} canManageStaff={canManageStaff} />
    );
}
