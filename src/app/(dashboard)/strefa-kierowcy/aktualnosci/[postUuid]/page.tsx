import { DriverZonePostDetailsPage } from '../../components/DriverZonePostDetailsPage';

export default async function DriverZoneLegalUpdateDetailsPage({
    params,
}: {
    params: Promise<{ postUuid: string }>;
}) {
    const { postUuid } = await params;

    return (
        <DriverZonePostDetailsPage kind="LEGAL_UPDATE" postUuid={postUuid} />
    );
}
