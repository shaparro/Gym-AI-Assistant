'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/authContext';

export default function GetProfilePage() {
    const { isAuthenticated, loading } = useAuth();
    const [profileData, setProfileData] = useState<any>(null);
    const [fetchStatus, setFetchStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        if (isAuthenticated) {
            fetchProfileData();
        }
    }, [isAuthenticated]);

    const fetchProfileData = async () => {
        try {
            setFetchStatus('loading');
            const response = await fetch('/api/profile', {
                method: 'GET',
                credentials: 'include',
            });

            if (response.ok) {
                const data = await response.json();
                setProfileData(data);
                setFetchStatus('success');
            } else {
                const error = await response.text();
                setErrorMessage(`Failed to fetch profile: ${error}`);
                setFetchStatus('error');
            }
        } catch (error: any) {
            console.error('Error fetching profile:', error);
            setErrorMessage(`Error: ${error.message}`);
            setFetchStatus('error');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-900">
                <div className="text-center">
                    <div className="animate-spin w-10 h-10 mx-auto text-indigo-500">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    </div>
                    <p className="mt-3 text-gray-400">Loading...</p>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-900">
                <div className="text-center text-white">
                    <h1 className="text-2xl mb-4">Not Authenticated</h1>
                    <p>Please log in to view your profile data.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-900 p-8">
            <div className="max-w-4xl mx-auto bg-gray-800 rounded-lg shadow-xl p-6">
                <h1 className="text-2xl font-bold text-white mb-6">Your Profile Data</h1>

                {fetchStatus === 'loading' && (
                    <div className="text-center py-8">
                        <div className="animate-spin w-8 h-8 mx-auto text-indigo-500">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        </div>
                        <p className="mt-3 text-gray-400">Fetching profile data...</p>
                    </div>
                )}

                {fetchStatus === 'error' && (
                    <div className="bg-red-900/50 text-red-200 p-4 rounded-md mb-6">
                        <p className="font-medium">Error</p>
                        <p>{errorMessage}</p>
                    </div>
                )}

                {fetchStatus === 'success' && profileData && (
                    <div>
                        <div className="bg-indigo-900/30 text-indigo-200 p-4 rounded-md mb-6">
                            <p>This page shows your raw profile data for testing purposes.</p>
                        </div>

                        <pre className="bg-gray-900 p-4 rounded-md overflow-x-auto text-sm text-gray-300">
                            {JSON.stringify(profileData, null, 2)}
                        </pre>
                    </div>
                )}

                <div className="mt-6">
                    <button
                        onClick={fetchProfileData}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition"
                    >
                        Refresh Data
                    </button>
                </div>
            </div>
        </div>
    );
} 