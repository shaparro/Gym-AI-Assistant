// Simple script to fetch user profile data
const fetch = require('node-fetch');

const fetchUserProfile = async () => {
    try {
        const response = await fetch('http://localhost:3001/api/profile', {
            method: 'GET',
            credentials: 'include',
            headers: {
                'Cookie': 'auth-token=YOUR_AUTH_TOKEN_HERE' // You'll need to add your actual auth token
            }
        });

        if (response.ok) {
            const profileData = await response.json();
            console.log('User Profile Data:', JSON.stringify(profileData, null, 2));
            return profileData;
        } else {
            const error = await response.text();
            throw new Error(`Failed to fetch profile data: ${error}`);
        }
    } catch (error) {
        console.error('Error fetching profile:', error);
        return null;
    }
};

fetchUserProfile(); 