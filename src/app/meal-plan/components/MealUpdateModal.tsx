import { useState } from 'react';
import { Meal } from '../../../lib/types';

interface MealUpdateModalProps {
    meal: Meal;
    onSave: (updatedMeal: Meal) => void;
    onClose: () => void;
    dayIndex?: number;
    mealIndex?: number;
}

export default function MealUpdateModal({
    meal,
    onSave,
    onClose,
    dayIndex,
    mealIndex
}: MealUpdateModalProps) {
    const [customRequest, setCustomRequest] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);
        setMessage(null);

        try {
            const response = await fetch('/api/meal-plan/update-meal', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    mealNumber: meal.mealNumber,
                    mealName: meal.mealName,
                    customRequest,
                    dayIndex,
                    mealIndex
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Nie udało się zaktualizować posiłku');
            }

            // Sprawdź, czy zostały użyte rzeczywiste wartości odżywcze
            if (data.message && data.message.includes('rzeczywistymi wartościami')) {
                setMessage('Zaktualizowano z rzeczywistymi wartościami odżywczymi!');
                setTimeout(() => {
                    onSave({ ...meal, ...data.meal });
                }, 1500);
            } else {
                onSave({ ...meal, ...data.meal });
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Wystąpił nieznany błąd');
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Zmień posiłek</h2>
                <p className="text-gray-600 dark:text-gray-300 mb-6">
                    Aktualizacja: <span className="font-medium">{meal.mealName}</span> - {meal.description}
                </p>

                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label htmlFor="customRequest" className="block text-gray-700 dark:text-gray-200 mb-2">
                            Co chcesz zjeść?
                        </label>
                        <textarea
                            id="customRequest"
                            className="w-full bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 border rounded-md p-2 min-h-[100px]"
                            placeholder="Np. 'Coś z kurczakiem i warzywami', 'Lekkie śniadanie z owocami', 'Posiłek wegetariański'"
                            value={customRequest}
                            onChange={(e) => setCustomRequest(e.target.value)}
                            required
                        />
                        <div className="mt-2 text-gray-600 dark:text-gray-400 text-sm space-y-1">
                            <p>Opisz, co chciałbyś zjeść. Im dokładniejszy opis, tym lepiej dopasuję posiłek do Twoich preferencji.</p>
                            <p className="text-indigo-600 dark:text-indigo-400">
                                <span className="font-semibold">Wskazówka:</span> System automatycznie sprawdza rzeczywiste wartości odżywcze poprzez bazę Open Food Facts!
                            </p>
                            <p className="text-indigo-600 dark:text-indigo-400">
                                Możesz również zapytać o konkretne produkty, np. "Big Mac z McDonald's" lub "Cheeseburger z McDonald's"
                            </p>
                        </div>
                    </div>

                    {error && (
                        <div className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 p-3 rounded-md mb-4">
                            {error}
                        </div>
                    )}

                    {message && (
                        <div className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 p-3 rounded-md mb-4">
                            {message}
                        </div>
                    )}

                    <div className="flex justify-end space-x-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md transition"
                            disabled={isSubmitting}
                        >
                            Anuluj
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition flex items-center"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Generowanie...
                                </>
                            ) : (
                                'Zaktualizuj posiłek'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
} 