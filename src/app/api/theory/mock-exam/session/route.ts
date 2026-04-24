import { NextResponse } from 'next/server';

import { createMockExamSession } from '@/app/(dashboard)/teoria/lib/mock-exam.server';

export const dynamic = 'force-dynamic';

export async function POST() {
    return NextResponse.json(createMockExamSession());
}
