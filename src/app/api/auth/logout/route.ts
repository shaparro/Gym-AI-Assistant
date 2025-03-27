import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
    try {
        const response = NextResponse.json(
            { success: true },
            { status: 200 }
        );

        // Clear the auth token cookie
        response.cookies.set({
            name: 'auth-token',
            value: '',
            expires: new Date(0), // Expired
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/',
        });

        return response;
    } catch (error) {
        console.error('Logout error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
} 