import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

export const runtime = 'nodejs';

// GET endpoint to check cookies
export async function GET(request: NextRequest) {
    // Get all cookies
    const cookies = request.cookies.getAll();
    const cookieInfo = cookies.map(cookie => ({
        name: cookie.name,
        value: cookie.name === 'auth-token'
            ? `${cookie.value.substring(0, 20)}...` // Show only part of the token for security
            : cookie.value,
        parsed: cookie.name === 'auth-token'
            ? verifyToken(cookie.value)
            : null
    }));

    // Log cookies for debugging
    console.log('📝 All cookies:', cookieInfo);

    // Check specifically for auth token
    const authToken = request.cookies.get('auth-token');
    console.log('🔑 Auth token present:', !!authToken);

    // Try to verify the token if present
    if (authToken) {
        const payload = verifyToken(authToken.value);
        console.log('🔑 Token verification result:', !!payload);
        console.log('🔑 Token payload:', payload);
    }

    return NextResponse.json({
        cookies: cookieInfo,
        hasAuthToken: !!request.cookies.get('auth-token'),
        timestamp: new Date().toISOString()
    });
} 