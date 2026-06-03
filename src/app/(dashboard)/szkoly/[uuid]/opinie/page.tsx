import { redirect } from 'next/navigation';

export default async function ReviewsIndexPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    redirect(`/szkoly/${uuid}/opinie/lista`);
}
