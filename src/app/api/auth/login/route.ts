import { NextRequest, NextResponse } from 'next/server';
import { authenticateUser } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
    try {
        const { username, password } = await request.json();

        if (!username || !password) {
            return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
        }

        // Authenticate the user
        const authResult = authenticateUser(username, password);

        if (!authResult) {
            return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 });
        }

        // Set auth token cookie
        const response = NextResponse.json({ success: true, userId: authResult.userId }, { status: 200 });

        // Set the auth token cookie with specific options for better security and logging
        console.log('🔐 Setting auth token cookie for user:', authResult.userId);
        console.log('🔑 Token starts with:', authResult.token.substring(0, 20) + '...');

        response.cookies.set({
            name: 'auth-token',
            value: authResult.token,
            path: '/',
            maxAge: 60 * 60 * 24 * 7, // 1 week
            httpOnly: true,
            sameSite: 'strict'
        });

        return response;
    } catch (error) {
        console.error('Login error:', error);
        return NextResponse.json({ error: 'An error occurred during login' }, { status: 500 });
    }
} 