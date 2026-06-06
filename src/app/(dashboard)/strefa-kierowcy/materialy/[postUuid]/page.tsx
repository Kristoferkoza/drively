import { DriverZonePostDetailsPage } from '../../components/DriverZonePostDetailsPage';

export default async function DriverZoneEducationalMaterialDetailsPage({
    params,
}: {
    params: Promise<{ postUuid: string }>;
}) {
    const { postUuid } = await params;

    return (
        <DriverZonePostDetailsPage
            kind="EDUCATIONAL_MATERIAL"
            postUuid={postUuid}
        />
    );
}
