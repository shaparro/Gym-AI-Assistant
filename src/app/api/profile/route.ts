import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { getDb, UserProfile } from '@/lib/db';

export const runtime = 'nodejs';

// Helper function to validate user authentication
function getUserIdFromRequest(request: NextRequest): number | null {
    const token = request.cookies.get('auth-token')?.value;
    if (!token) return null;

    const payload = verifyToken(token);
    if (!payload) return null;

    return payload.sub;
}

// GET user profile
export async function GET(request: NextRequest) {
    try {
        const userId = getUserIdFromRequest(request);

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const db = getDb();
        const profile = db.getUserProfile(userId);

        if (!profile) {
            // Return empty profile structure if none exists yet
            return NextResponse.json({
                userId,
                lastUpdated: null
            }, { status: 200 });
        }

        return NextResponse.json(profile, { status: 200 });
    } catch (error) {
        console.error('Error fetching profile:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// POST update user profile
export async function POST(request: NextRequest) {
    try {
        const userId = getUserIdFromRequest(request);

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();

        // Basic validation
        if (!body || typeof body !== 'object') {
            return NextResponse.json({ error: 'Invalid profile data' }, { status: 400 });
        }

        // Ensure userId in the profile matches the authenticated user
        if (body.userId && body.userId !== userId) {
            return NextResponse.json({ error: 'Cannot update profile for another user' }, { status: 403 });
        }

        // Set the correct userId
        const profileData: UserProfile = {
            ...body,
            userId
        };

        const db = getDb();
        const updatedProfile = db.createOrUpdateUserProfile(profileData);

        return NextResponse.json(updatedProfile, { status: 200 });
    } catch (error) {
        console.error('Error updating profile:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
} 