import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
    const token = request.cookies.get('auth-token')?.value;

    if (!token) {
        return NextResponse.json(
            { authenticated: false },
            { status: 401 }
        );
    }

    const decodedToken = verifyToken(token);

    if (!decodedToken) {
        return NextResponse.json(
            { authenticated: false },
            { status: 401 }
        );
    }

    return NextResponse.json(
        { authenticated: true, userId: decodedToken.sub },
        { status: 200 }
    );
} 