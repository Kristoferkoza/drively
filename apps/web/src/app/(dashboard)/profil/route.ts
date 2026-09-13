import { redirect } from 'next/navigation';

import { dashboardRoutes } from '@/lib/routes';

import { tabOptions } from './lib/constants';

export async function GET() {
    const defaultTabValue = tabOptions[0].value;
    redirect(dashboardRoutes.profileTab.format({ tab: defaultTabValue }));
}
