import { redirect } from 'next/navigation';

import { searchRoutes } from '@/lib/routes';

export async function GET() {
    redirect(searchRoutes.categoryPicker.format());
}
