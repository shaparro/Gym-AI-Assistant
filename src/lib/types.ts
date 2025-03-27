/**
 * Definicje typów dla aplikacji GymApp
 */

// Definicje związane z planem żywieniowym
export interface Ingredient {
    name: string;
    amount: string;
}

export interface Meal {
    mealNumber: number;
    mealName: string;
    description: string;
    ingredients: Ingredient[];
    calories: number;
    macros: {
        protein: string;
        carbs: string;
        fats: string;
    };
}

export interface DailyMealPlan {
    day: string;
    meals: Meal[];
}

export interface WeeklyMealPlan {
    mealPlan: DailyMealPlan[];
} 