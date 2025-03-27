'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/authContext';

export default function ApiTestPage() {
    const { isAuthenticated, loading, userId } = useAuth();
    const [results, setResults] = useState<{
        cookies?: any;
        mealPlanCheck?: any;
        mealPlan?: any;
        errors?: Record<string, string>;
    }>({});
    const [testRunning, setTestRunning] = useState(false);

    const runTests = async () => {
        setTestRunning(true);
        const newResults: any = { errors: {} };

        try {
            // Test 1: Check cookies
            const cookiesResponse = await fetch('/api/auth/check-cookies', {
                method: 'GET',
                credentials: 'include'
            });
            newResults.cookies = await cookiesResponse.json();
        } catch (error) {
            newResults.errors.cookies = (error as Error).message;
        }

        try {
            // Test 2: Check meal plan API accessibility
            const mealPlanCheckResponse = await fetch('/api/meal-plan-check', {
                method: 'GET',
                credentials: 'include'
            });
            newResults.mealPlanCheck = await mealPlanCheckResponse.json();
        } catch (error) {
            newResults.errors.mealPlanCheck = (error as Error).message;
        }

        try {
            // Test 3: Try to fetch meal plan
            const mealPlanResponse = await fetch('/api/meal-plan', {
                method: 'GET',
                credentials: 'include'
            });
            if (mealPlanResponse.ok) {
                newResults.mealPlan = { status: mealPlanResponse.status, statusText: mealPlanResponse.statusText };
                const data = await mealPlanResponse.json();
                newResults.mealPlan.data = data.mealPlan ? `Received meal plan with ${data.mealPlan.length} days` : 'No meal plan data';
            } else {
                newResults.mealPlan = {
                    status: mealPlanResponse.status,
                    statusText: mealPlanResponse.statusText,
                    error: await mealPlanResponse.json()
                };
            }
        } catch (error) {
            newResults.errors.mealPlan = (error as Error).message;
        }

        setResults(newResults);
        setTestRunning(false);
    };

    return (
        <div className="min-h-screen bg-gray-900 p-8">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold text-white mb-6">API Test Page</h1>

                <div className="bg-gray-800 p-4 rounded-lg mb-6">
                    <h2 className="text-xl font-semibold text-white mb-2">Authentication Status</h2>
                    {loading ? (
                        <p className="text-gray-400">Loading authentication state...</p>
                    ) : (
                        <div className="text-gray-300">
                            <p><strong>Authenticated:</strong> {isAuthenticated ? 'Yes' : 'No'}</p>
                            {isAuthenticated && <p><strong>User ID:</strong> {userId}</p>}
                        </div>
                    )}
                </div>

                <button
                    onClick={runTests}
                    disabled={testRunning || loading || !isAuthenticated}
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-md transition disabled:opacity-50 disabled:cursor-not-allowed mb-6"
                >
                    {testRunning ? 'Running Tests...' : 'Run API Tests'}
                </button>

                {results.cookies && (
                    <div className="bg-gray-800 p-4 rounded-lg mb-6">
                        <h2 className="text-xl font-semibold text-white mb-2">Cookies Check</h2>
                        <pre className="bg-gray-900 p-4 rounded text-gray-300 overflow-auto">
                            {JSON.stringify(results.cookies, null, 2)}
                        </pre>
                    </div>
                )}

                {results.mealPlanCheck && (
                    <div className="bg-gray-800 p-4 rounded-lg mb-6">
                        <h2 className="text-xl font-semibold text-white mb-2">Meal Plan API Check</h2>
                        <pre className="bg-gray-900 p-4 rounded text-gray-300 overflow-auto">
                            {JSON.stringify(results.mealPlanCheck, null, 2)}
                        </pre>
                    </div>
                )}

                {results.mealPlan && (
                    <div className="bg-gray-800 p-4 rounded-lg mb-6">
                        <h2 className="text-xl font-semibold text-white mb-2">Meal Plan Fetch Result</h2>
                        <pre className="bg-gray-900 p-4 rounded text-gray-300 overflow-auto">
                            {JSON.stringify(results.mealPlan, null, 2)}
                        </pre>
                    </div>
                )}

                {Object.keys(results.errors || {}).length > 0 && (
                    <div className="bg-red-900/50 p-4 rounded-lg">
                        <h2 className="text-xl font-semibold text-red-200 mb-2">Errors</h2>
                        <pre className="bg-red-950 p-4 rounded text-red-300 overflow-auto">
                            {JSON.stringify(results.errors, null, 2)}
                        </pre>
                    </div>
                )}
            </div>
        </div>
    );
} 