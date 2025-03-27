import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

// Simple GET endpoint to check if the meal plan API is accessible
export async function GET(request: NextRequest) {
    console.log('📥 Received meal plan check request');

    // Check for auth token but don't require it
    const authToken = request.cookies.get('auth-token');
    console.log('🔑 Auth token present in check endpoint:', !!authToken);

    return NextResponse.json({
        message: 'Meal plan API is accessible',
        hasAuthToken: !!authToken,
        timestamp: new Date().toISOString()
    });
} 