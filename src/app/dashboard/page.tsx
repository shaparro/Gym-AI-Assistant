'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/authContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function DashboardPage() {
    const { isAuthenticated, userId, loading } = useAuth();
    const router = useRouter();
    const [hasProfile, setHasProfile] = useState<boolean | null>(null);
    const [profileLoading, setProfileLoading] = useState(true);

    // Redirect if not authenticated
    useEffect(() => {
        if (!loading && !isAuthenticated) {
            router.replace('/login');
        }
    }, [isAuthenticated, loading, router]);

    // Check if user has completed profile
    useEffect(() => {
        if (isAuthenticated && userId) {
            const checkProfile = async () => {
                try {
                    setProfileLoading(true);
                    const response = await fetch('/api/profile', {
                        method: 'GET',
                        credentials: 'include',
                    });

                    if (response.ok) {
                        const data = await response.json();
                        // Consider profile complete if it has lastUpdated value
                        setHasProfile(!!data.lastUpdated);
                    } else {
                        setHasProfile(false);
                    }
                } catch (error) {
                    console.error('Error checking profile:', error);
                    setHasProfile(false);
                } finally {
                    setProfileLoading(false);
                }
            };

            checkProfile();
        }
    }, [isAuthenticated, userId]);

    // If still loading authentication
    if (loading || profileLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-900 dark:bg-gray-900 bg-white dark:text-white text-gray-900">
                <div className="text-center">
                    <svg className="animate-spin w-10 h-10 mx-auto text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="mt-3 text-gray-400 dark:text-gray-400 text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    // If profile is not completed, show alert
    if (hasProfile === false) {
        return (
            <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">
                <main className="max-w-7xl mx-auto p-6">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
                        <div className="flex items-center text-amber-400 mb-4">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 mr-2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                            </svg>
                            <h2 className="text-xl font-bold">Profile Incomplete</h2>
                        </div>
                        <p className="text-gray-600 dark:text-gray-300 mb-6">
                            Please complete your fitness profile to access personalized workout recommendations and track your progress.
                        </p>
                        <Link
                            href="/profile"
                            className="inline-block px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-md shadow-sm transition-colors"
                        >
                            Complete Your Profile
                        </Link>
                    </div>
                </main>
            </div>
        );
    }

    // Regular dashboard view
    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">
            <main className="max-w-7xl mx-auto p-6">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
                    <h2 className="text-2xl font-bold mb-4">Welcome to your Dashboard</h2>
                    <p className="mb-4">
                        You are successfully logged in with user ID: {userId}
                    </p>
                    <p className="text-gray-600 dark:text-gray-400">
                        Your profile is complete! In a real application, you would see personalized workout recommendations,
                        nutrition plans, and progress tracking based on your profile data.
                    </p>
                </div>
            </main>
        </div>
    );
} 