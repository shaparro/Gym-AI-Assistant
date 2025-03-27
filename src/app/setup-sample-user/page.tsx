'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function SetupSampleUserPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);

    const setupSampleUser = async () => {
        try {
            setLoading(true);
            setError(null);

            const response = await fetch('/api/setup-sample-user', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            const data = await response.json();

            if (response.ok) {
                setResult(data);
            } else {
                setError(data.error || 'Failed to create sample user');
            }
        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center">
            <div className="max-w-md w-full bg-gray-800 rounded-lg shadow-lg p-8">
                <h1 className="text-2xl font-bold text-white mb-6 text-center">Setup Sample User</h1>

                {!result ? (
                    <div className="space-y-6">
                        <p className="text-gray-300">
                            This page will create a sample user with complete profile data for testing the meal plan generation.
                        </p>

                        <div className="bg-gray-700 rounded-md p-4">
                            <p className="text-gray-300 mb-2">
                                <span className="font-semibold">Username:</span> gymbros
                            </p>
                            <p className="text-gray-300">
                                <span className="font-semibold">Password:</span> gymbros
                            </p>
                        </div>

                        <button
                            onClick={setupSampleUser}
                            disabled={loading}
                            className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-md transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Creating...' : 'Create Sample User'}
                        </button>

                        {error && (
                            <div className="bg-red-900/50 text-red-200 p-4 rounded-md">
                                <p className="font-medium">Error</p>
                                <p>{error}</p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-6">
                        <div className="bg-green-900/50 text-green-200 p-4 rounded-md">
                            <p className="font-medium">Success!</p>
                            <p>Sample user created successfully.</p>
                        </div>

                        <div className="bg-gray-700 rounded-md p-4">
                            <p className="text-gray-300 mb-2">
                                <span className="font-semibold">Username:</span> {result.username}
                            </p>
                            <p className="text-gray-300">
                                <span className="font-semibold">Password:</span> {result.password}
                            </p>
                        </div>

                        <div className="flex space-x-4">
                            <button
                                onClick={() => router.push('/login')}
                                className="flex-1 py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-md transition"
                            >
                                Go to Login
                            </button>

                            <button
                                onClick={() => router.push('/meal-plan')}
                                className="flex-1 py-2 px-4 bg-gray-600 hover:bg-gray-700 text-white font-semibold rounded-md transition"
                            >
                                Go to Meal Plan
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
} 