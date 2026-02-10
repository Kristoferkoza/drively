import { redirect } from 'next/navigation';

import { tabOptions } from './lib/constants';

export async function GET() {
    // TODO: Add check if user is logged in (if not -> redirect to /logowanie)

    // Redirect to the first tab route
    const defaultTabValue = tabOptions[0].value;
    redirect(`/profil/${defaultTabValue}`);
}
