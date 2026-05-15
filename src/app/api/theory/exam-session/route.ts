import { NextResponse } from 'next/server';

import { createExamSession } from '@/app/(dashboard)/teoria/lib/exam-session.server';

export const dynamic = 'force-dynamic';

export async function POST() {
    return NextResponse.json(createExamSession());
}
