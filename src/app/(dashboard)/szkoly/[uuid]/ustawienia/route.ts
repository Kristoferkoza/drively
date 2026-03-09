import { redirect } from 'next/navigation';

import { tabOptions } from './lib/constants';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ uuid: string }> },
) {
    const { uuid } = await params;
    const defaultTabValue = tabOptions[0].value;

    redirect(`/szkoly/${uuid}/ustawienia/${defaultTabValue}`);
}