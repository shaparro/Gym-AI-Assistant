// This script directly accesses the in-memory database
// to retrieve a user profile without needing authentication

const { getDb } = require('./src/lib/db');

// Get the database instance
const db = getDb();

// Get the user with username 'test' (the default test user)
const testUser = db.getUserByUsername('test');

if (testUser) {
    console.log('Test user found:', testUser);

    // Get the profile for this user
    const userProfile = db.getUserProfile(testUser.id);

    if (userProfile) {
        console.log('User Profile Data:', JSON.stringify(userProfile, null, 2));
    } else {
        console.log('No profile found for test user');
    }
} else {
    console.log('Test user not found');
} 