import { redirect } from 'next/navigation';

import { tabOptions } from './lib/constants';

export async function GET() {
    const defaultTabValue = tabOptions[0].value;
    redirect(`/profil/${defaultTabValue}`);
}
