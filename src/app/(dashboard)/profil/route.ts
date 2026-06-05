import { redirect } from 'next/navigation';

import { routePath } from '@/lib/routes';

import { tabOptions } from './lib/constants';

export async function GET() {
    const defaultTabValue = tabOptions[0].value;
    redirect(routePath('/profil/{tab}').format({ tab: defaultTabValue }));
}
