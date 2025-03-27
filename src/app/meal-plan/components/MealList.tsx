import React from 'react';
import { Meal } from '../../../lib/types';

interface MealListProps {
    meals: Meal[];
    onUpdateMeal: (meal: Meal) => void;
}

export default function MealList({ meals, onUpdateMeal }: MealListProps) {
    // Oblicz łączne wartości odżywcze
    const calculateDayTotals = (meals: Meal[]) => {
        let totalCalories = 0;
        let totalProtein = 0;
        let totalCarbs = 0;
        let totalFats = 0;

        meals.forEach(meal => {
            totalCalories += meal.calories || 0;
            totalProtein += parseInt(meal.macros.protein) || 0;
            totalCarbs += parseInt(meal.macros.carbs) || 0;
            totalFats += parseInt(meal.macros.fats) || 0;
        });

        return {
            calories: totalCalories,
            protein: totalProtein,
            carbs: totalCarbs,
            fats: totalFats
        };
    };

    const totals = calculateDayTotals(meals);

    return (
        <div>
            {/* Day summary */}
            <div className="mb-8 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4">Podsumowanie dnia</h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-3 text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Kalorie</p>
                        <p className="text-xl font-bold text-gray-800 dark:text-white">{totals.calories} kcal</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-3 text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Białko</p>
                        <p className="text-xl font-bold text-gray-800 dark:text-white">{totals.protein}g</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-3 text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Węglowodany</p>
                        <p className="text-xl font-bold text-gray-800 dark:text-white">{totals.carbs}g</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-3 text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Tłuszcze</p>
                        <p className="text-xl font-bold text-gray-800 dark:text-white">{totals.fats}g</p>
                    </div>
                </div>
            </div>

            {/* Meals list */}
            <div className="space-y-6">
                {meals.map((meal) => (
                    <div key={meal.mealNumber} className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6 relative group">
                        {/* Update meal button */}
                        <button
                            onClick={() => onUpdateMeal(meal)}
                            className="absolute top-4 right-4 bg-indigo-600 hover:bg-indigo-700 text-white p-1 rounded-md transition opacity-0 group-hover:opacity-100 focus:opacity-100"
                            title="Zmień posiłek"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                        </button>

                        <div className="flex flex-col md:flex-row md:justify-between">
                            <div className="mb-4 md:mb-0">
                                <h3 className="text-xl font-semibold text-gray-800 dark:text-white">{meal.mealName}</h3>
                                <p className="text-indigo-600 dark:text-indigo-400 font-medium mt-1">{meal.description}</p>
                            </div>
                            <div className="text-right text-gray-600 dark:text-gray-300">
                                <div className="text-gray-800 dark:text-white font-bold">{meal.calories} kcal</div>
                                <div className="text-sm">
                                    B: {meal.macros.protein} | T: {meal.macros.fats} | W: {meal.macros.carbs}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4">
                            <h4 className="text-gray-700 dark:text-gray-300 font-medium mb-2">Składniki:</h4>
                            <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                                {meal.ingredients.map((ingredient, i) => (
                                    <li key={i} className="text-gray-600 dark:text-gray-400">
                                        {ingredient.name}: <span className="text-gray-500 dark:text-gray-500">{ingredient.amount}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
} 