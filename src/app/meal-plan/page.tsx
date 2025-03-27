'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/authContext';
import MealUpdateModal from './components/MealUpdateModal';
import DaySelector from './components/DaySelector';
import MealList from './components/MealList';
import { DailyMealPlan, Meal } from '../../lib/types';

interface Ingredient {
    name: string;
    amount: string;
}

interface WeeklyMealPlan {
    mealPlan: DailyMealPlan[];
}

// Define the status type more explicitly
interface FetchStatusObject {
    isLoading: boolean;
    error: string | null;
}

type FetchStatus = FetchStatusObject;

export default function MealPlanPage() {
    const { isAuthenticated, loading, userId } = useAuth();
    const router = useRouter();
    const [mealPlan, setMealPlan] = useState<DailyMealPlan[] | null>(null);
    const [selectedDay, setSelectedDay] = useState<string | null>(null);
    const [fetchStatus, setFetchStatus] = useState<FetchStatus>({ isLoading: false, error: null });

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);

    useEffect(() => {
        if (!loading && !isAuthenticated) {
            router.replace('/login');
        } else if (isAuthenticated) {
            // First check if the API is accessible
            checkMealPlanApi();
        }
    }, [isAuthenticated, loading, router]);

    // Function to check if the meal plan API is accessible
    const checkMealPlanApi = async () => {
        try {
            console.log('🔍 Checking if meal plan API is accessible...');
            const response = await fetch('/api/meal-plan-check', {
                method: 'GET',
                credentials: 'include' // Include cookies in the request
            });

            const data = await response.json();
            console.log('✅ Meal plan API check result:', data);

            if (response.ok) {
                // If the check is successful, proceed to fetch the meal plan
                fetchMealPlan();
            } else {
                setFetchStatus({
                    isLoading: false,
                    error: 'Failed to access meal plan API. Please try again later.'
                });
            }
        } catch (error) {
            console.error('❌ Error checking meal plan API:', error);
            setFetchStatus({
                isLoading: false,
                error: 'Error connecting to the server. Please try again later.'
            });
        }
    };

    const fetchMealPlan = async () => {
        console.log('🍽️ Rozpoczynam pobieranie planu posiłków');
        setFetchStatus({ isLoading: true, error: null });

        try {
            console.log('📤 Wysyłam żądanie do /api/meal-plan');
            const response = await fetch('/api/meal-plan', {
                credentials: 'include' // Dodajemy tę linię, aby ciasteczka były wysyłane
            });
            console.log(`📥 Odpowiedź otrzymana: ${response.status} ${response.statusText}`);

            if (!response.ok) {
                const errorData = await response.json();
                console.error('❌ Błąd serwera:', errorData);
                throw new Error(errorData.error || 'Nie udało się pobrać planu posiłków');
            }

            const data = await response.json();
            console.log('✅ Plan posiłków pobrany pomyślnie:', data);

            if (data && data.mealPlan && Array.isArray(data.mealPlan)) {
                setMealPlan(data.mealPlan);

                // Set default selected day to the first day
                if (data.mealPlan.length > 0) {
                    setSelectedDay(data.mealPlan[0].day);
                    console.log(`📅 Domyślnie wybrany dzień: ${data.mealPlan[0].day}`);
                }

                setFetchStatus({ isLoading: false, error: null });
            } else {
                console.error('❌ Nieprawidłowa struktura danych:', data);
                throw new Error('Nieprawidłowa struktura danych planu posiłków');
            }
        } catch (error) {
            console.error('❌ Błąd podczas pobierania planu posiłków:', error);
            setFetchStatus({
                isLoading: false,
                error: error instanceof Error ? error.message : 'Wystąpił nieznany błąd'
            });
        }
    };

    // Helper function to check if status matches a specific value
    const isStatus = (status: 'idle' | 'loading' | 'success' | 'error'): boolean => {
        if (status === 'loading') return fetchStatus.isLoading;
        if (status === 'error') return !!fetchStatus.error;
        if (status === 'success') return !fetchStatus.isLoading && !fetchStatus.error && !!mealPlan;
        if (status === 'idle') return !fetchStatus.isLoading && !fetchStatus.error && !mealPlan;
        return false;
    };

    // Helper function to calculate total calories and macros for a day
    const calculateDayTotals = (meals: Meal[]) => {
        const totals = {
            calories: 0,
            protein: 0,
            carbs: 0,
            fats: 0,
        };

        meals.forEach(meal => {
            totals.calories += meal.calories;
            // Handle both formats: with or without "g" suffix
            totals.protein += parseInt(meal.macros.protein);
            totals.carbs += parseInt(meal.macros.carbs);
            totals.fats += parseInt(meal.macros.fats);
        });

        return totals;
    };

    // Function to handle meal update 
    const handleUpdateMeal = (meal: Meal) => {
        setSelectedMeal(meal);
        setIsModalOpen(true);

        // Znajdź i zachowaj indeksy dnia i posiłku
        if (mealPlan && selectedDay) {
            const dayIndex = mealPlan.findIndex(day => day.day === selectedDay);
            const dayMeals = mealPlan[dayIndex]?.meals || [];
            const mealIndex = dayMeals.findIndex(m => m.mealNumber === meal.mealNumber);
            console.log(`Debug: dayIndex=${dayIndex}, mealIndex=${mealIndex}`);

            // Zapisz indeksy jako atrybuty w obiekcie posiłku dla późniejszego użycia
            setSelectedMeal({
                ...meal,
                dayIndex,
                mealIndex
            } as any);
        }
    };

    // Function to update the meal plan after a successful meal update
    const handleSaveMeal = async (updatedMeal: Meal) => {
        if (!mealPlan || !selectedDay) return;

        // Create a copy of the meal plan and update the specific meal
        const updatedMealPlan = [...mealPlan];
        const dayIndex = updatedMealPlan.findIndex(day => day.day === selectedDay);

        if (dayIndex !== -1) {
            const mealIndex = updatedMealPlan[dayIndex].meals.findIndex(meal => meal.mealNumber === updatedMeal.mealNumber);

            if (mealIndex !== -1) {
                updatedMealPlan[dayIndex].meals[mealIndex] = updatedMeal;
                setMealPlan(updatedMealPlan);

                // Save to the API
                try {
                    const response = await fetch('/api/meal-plan', {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        credentials: 'include',
                        body: JSON.stringify({ mealPlan: updatedMealPlan }),
                    });

                    if (!response.ok) {
                        throw new Error('Nie udało się zaktualizować planu posiłków');
                    }
                } catch (error) {
                    console.error('Błąd podczas aktualizacji planu posiłków:', error);
                }
            }
        }

        setIsModalOpen(false);
        setSelectedMeal(null);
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
                    <p>Please log in to view your meal plan.</p>
                </div>
            </div>
        );
    }

    const activeDayPlan = mealPlan?.find(day => day.day === selectedDay);
    const activeDayTotals = activeDayPlan ? calculateDayTotals(activeDayPlan.meals) : null;

    // Regular dashboard view
    return (
        <div className="container mx-auto px-4 py-8 bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white min-h-screen">
            <div className="mb-8">
                <h1 className="text-3xl font-bold mb-4">Twój Plan Posiłków</h1>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                    Plan posiłków dostosowany do Twoich celów i preferencji dietetycznych.
                </p>
                <div className="bg-blue-50 dark:bg-blue-900/30 border-l-4 border-blue-500 p-4 mb-6">
                    <p className="font-medium dark:text-blue-200">💡 Porada:</p>
                    <p className="dark:text-gray-300">Wartości odżywcze są obliczane na podstawie rzeczywistych danych z bazy Open Food Facts, gdy są dostępne.</p>
                    <p className="dark:text-gray-300">Podczas edycji posiłku, spróbuj użyć konkretnej nazwy produktu (np. "Big Mac z McDonald's") aby uzyskać dokładne wartości odżywcze.</p>
                </div>

                {/* Existing button */}
                <button
                    onClick={fetchMealPlan}
                    disabled={fetchStatus.isLoading}
                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded mr-4 min-w-[200px]"
                >
                    {fetchStatus.isLoading ? 'Generowanie planu...' : 'Wygeneruj Plan Posiłków'}
                </button>
            </div>

            {isStatus('loading') && (
                <div className="text-center py-12">
                    <div className="animate-spin w-10 h-10 mx-auto text-indigo-500">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    </div>
                    <p className="mt-3 text-gray-600 dark:text-gray-400">Generowanie planu żywieniowego przy pomocy AI...</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-500">To może zająć do 30 sekund</p>
                </div>
            )}

            {isStatus('error') && (
                <div className="bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-200 p-6 rounded-lg mb-8">
                    <h3 className="text-xl font-medium mb-2">Błąd</h3>
                    <p>{fetchStatus.error}</p>
                    {fetchStatus.error?.includes('Profile not found') && (
                        <div className="mt-4">
                            <button
                                onClick={() => router.push('/profile')}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition"
                            >
                                Uzupełnij profil
                            </button>
                        </div>
                    )}
                    <div className="mt-4">
                        <button
                            onClick={fetchMealPlan}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition"
                        >
                            Spróbuj ponownie
                        </button>
                    </div>
                </div>
            )}

            {isStatus('success') && mealPlan && selectedDay && (
                <div>
                    <DaySelector
                        days={mealPlan.map(day => day.day)}
                        selectedDay={selectedDay}
                        onSelectDay={setSelectedDay}
                    />

                    <MealList
                        meals={mealPlan.find(day => day.day === selectedDay)?.meals || []}
                        onUpdateMeal={handleUpdateMeal}
                    />

                    <div className="mt-8 flex justify-center">
                        <button
                            onClick={fetchMealPlan}
                            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-md shadow-sm transition-colors"
                            disabled={isStatus('loading')}
                        >
                            {isStatus('loading') ? 'Generowanie...' : 'Wygeneruj nowy plan'}
                        </button>
                    </div>
                </div>
            )}

            {/* Meal update modal */}
            {isModalOpen && selectedMeal && (
                <MealUpdateModal
                    meal={selectedMeal}
                    onSave={handleSaveMeal}
                    onClose={() => {
                        setIsModalOpen(false);
                        setSelectedMeal(null);
                    }}
                    dayIndex={(selectedMeal as any).dayIndex}
                    mealIndex={(selectedMeal as any).mealIndex}
                />
            )}
        </div>
    );
} 