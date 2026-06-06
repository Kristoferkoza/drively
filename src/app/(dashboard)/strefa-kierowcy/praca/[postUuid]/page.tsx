import { DriverZonePostDetailsPage } from '../../components/DriverZonePostDetailsPage';

export default async function DriverZoneJobOfferDetailsPage({
    params,
}: {
    params: Promise<{ postUuid: string }>;
}) {
    const { postUuid } = await params;

    return <DriverZonePostDetailsPage kind="JOB_OFFER" postUuid={postUuid} />;
}
