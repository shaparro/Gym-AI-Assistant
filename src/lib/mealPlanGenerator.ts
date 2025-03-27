import { UserProfile } from './db';
import { getNutritionForIngredients } from './nutritionService';

// Helper types for meal plan generation
interface Ingredient {
    name: string;
    amount: string;
}

interface Meal {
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

interface DailyMealPlan {
    day: string;
    meals: Meal[];
}

interface WeeklyMealPlan {
    mealPlan: DailyMealPlan[];
}

// Days of the week in Polish
const DAYS_OF_WEEK = [
    'Poniedziałek',
    'Wtorek',
    'Środa',
    'Czwartek',
    'Piątek',
    'Sobota',
    'Niedziela'
];

// Meal names in Polish
const MEAL_NAMES = [
    'Śniadanie',
    'Drugie śniadanie',
    'Obiad',
    'Podwieczorek',
    'Kolacja',
    'Przekąska'
];

// Deepseek API integration for meal plan generation
import OpenAI from "openai";

const openai = new OpenAI({
    baseURL: 'https://api.deepseek.com',
    apiKey: process.env.DEEPSEEK_API_KEY
});

// Define the Deepseek API response type
interface DeepseekResponse {
    choices: Array<{
        message: {
            content: string;
        };
    }>;
}

// Add retry configuration
const RETRY_CONFIG = {
    maxRetries: 3,
    initialTimeout: 90000, // 90 seconds
    maxTimeout: 180000,    // 3 minutes
    backoffFactor: 1.5
};

/**
 * Sleep for a specified duration
 */
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Generate a weekly meal plan based on user profile using Deepseek API
 */
export async function generateWeeklyMealPlan(profile: UserProfile): Promise<WeeklyMealPlan> {
    console.log('🍽️ Starting meal plan generation process...');
    console.log('⚙️ Using profile data:', JSON.stringify({
        mealsPerDay: profile.eatingHabits?.mealsPerDay,
        targetCalories: profile.eatingHabits?.targetCalories,
        macros: profile.eatingHabits?.macros,
        dietaryRestrictions: profile.dietaryRestrictions,
        likes: profile.foodPreferences?.likes,
        dislikes: profile.foodPreferences?.dislikes,
        intolerances: profile.foodPreferences?.intolerances
    }, null, 2));

    // Create a complete meal plan by generating each day separately
    console.log('🗓️ Generating meal plan day by day to avoid timeouts...');
    const completeMealPlan: DailyMealPlan[] = [];

    for (let dayIndex = 0; dayIndex < DAYS_OF_WEEK.length; dayIndex++) {
        const day = DAYS_OF_WEEK[dayIndex];
        console.log(`🗓️ Generating plan for ${day} (${dayIndex + 1}/7)...`);

        try {
            // Generate a single day's meal plan, passing previously generated plans
            const dailyPlan = await generateDailyMealPlan(profile, day, completeMealPlan);
            completeMealPlan.push(dailyPlan);
            console.log(`✅ Successfully generated plan for ${day}`);

            // Small delay between requests to avoid rate limiting
            if (dayIndex < DAYS_OF_WEEK.length - 1) {
                console.log('⏳ Short pause before next day generation...');
                await sleep(1000);
            }
        } catch (error) {
            console.error(`❌ Failed to generate plan for ${day}:`, error);
            console.log(`⚠️ Creating fallback meal plan for ${day}`);
            completeMealPlan.push(createFallbackDailyMealPlan(profile, day));
        }
    }

    console.log('🎉 Complete weekly meal plan generated successfully!');
    return { mealPlan: completeMealPlan };
}

/**
 * Generate a single day's meal plan
 */
async function generateDailyMealPlan(profile: UserProfile, day: string, previousDays: DailyMealPlan[] = []): Promise<DailyMealPlan> {
    let lastError: Error | null = null;
    let currentTimeout = RETRY_CONFIG.initialTimeout;

    for (let attempt = 1; attempt <= RETRY_CONFIG.maxRetries; attempt++) {
        try {
            console.log(`📝 Day: ${day} - Attempt ${attempt}/${RETRY_CONFIG.maxRetries} with timeout ${currentTimeout / 1000}s`);

            // Extract relevant profile data for meal planning
            const mealsPerDay = profile.eatingHabits?.mealsPerDay || 3;
            const targetCalories = profile.eatingHabits?.targetCalories || 2000;
            const macros = profile.eatingHabits?.macros || { protein: 30, carbs: 40, fats: 30 };
            const dietaryRestrictions = profile.dietaryRestrictions || [];
            const foodPreferences = profile.foodPreferences || { likes: [], dislikes: [], intolerances: [] };

            // Create a summary of previously generated days to encourage variety
            let previousMealsSummary = '';
            let alreadyUsedRecipes = '';
            if (previousDays.length > 0) {
                // Detailed list of already generated meals to avoid repetition
                alreadyUsedRecipes = previousDays.map(prevDay => {
                    return prevDay.meals.map(meal =>
                        `${meal.description} (${meal.mealName}, ${prevDay.day})`
                    ).join('\n');
                }).join('\n');

                // More concise summary for context
                previousMealsSummary = `
                Wcześniej wygenerowane dni (CAŁKOWICIE UNIKAJ POWTARZANIA TYCH SAMYCH POTRAW):
                ${previousDays.map(prevDay => {
                    return `
                    ${prevDay.day}:
                    ${prevDay.meals.map(meal =>
                        `- ${meal.mealName}: ${meal.description}`
                    ).join('\n                    ')}
                    `;
                }).join('\n                ')}
                `;
            }

            // Create prompt text with user profile data for a single day
            console.log(`📝 Creating prompt for ${day}...`);
            const promptText = `
                Jesteś kreatywnym polskim dietetykiem. Stwórz unikalny, zróżnicowany 1-dniowy plan żywieniowy na ${day}.
                
                NAJWAŻNIEJSZE WYTYCZNE:
                1. Wszystkie nazwy, składniki i opisy MUSZĄ być w języku POLSKIM.
                2. Zaproponuj UNIKALNE i RÓŻNORODNE potrawy - ABSOLUTNIE NIE POWTARZAJ tych samych potraw z poprzednich dni.
                3. Bądź KREATYWNY i INNOWACYJNY - proponuj interesujące, nietypowe połączenia składników.
                4. NIE OGRANICZAJ SIĘ tylko do preferowanych produktów użytkownika - wprowadź różnorodność.
                5. Zaproponuj potrawy z różnych kuchni świata, ale korzystając z polskich nazw składników.
                6. Każdy posiłek musi mieć UNIKALNĄ i OPISOWĄ nazwę - nie powtarzaj nazw z poprzednich dni.
                
                Dane profilu użytkownika:
                - Liczba posiłków dziennie: ${mealsPerDay}
                - Docelowa ilość kalorii: ${targetCalories} kcal
                - Rozkład makroskładników: Białko: ${macros.protein}%, Węglowodany: ${macros.carbs}%, Tłuszcze: ${macros.fats}%
                - Ograniczenia dietetyczne: ${dietaryRestrictions.length > 0 ? dietaryRestrictions.join(', ') : 'brak'}
                - Preferowane produkty: ${foodPreferences.likes && foodPreferences.likes.length > 0 ? foodPreferences.likes.join(', ') : 'brak szczególnych preferencji'}
                - Nielubiane produkty: ${foodPreferences.dislikes && foodPreferences.dislikes.length > 0 ? foodPreferences.dislikes.join(', ') : 'brak'}
                - Nietolerancje pokarmowe: ${foodPreferences.intolerances && foodPreferences.intolerances.length > 0 ? foodPreferences.intolerances.join(', ') : 'brak'}
                
                ${previousMealsSummary}
                
                WCZEŚNIEJ UŻYTE PRZEPISY (ABSOLUTNIE NIE POWTARZAJ ŻADNEGO Z NICH):
                ${alreadyUsedRecipes}
                
                BARDZO WAŻNE ZASADY:
                - Zamiast "Owsianka z owocami" napisz np. "Kremowa owsianka z malinami, pistacjami i miodem"
                - Zamiast "Kanapka z szynką" napisz np. "Razowa kanapka z szynką dojrzewającą, rukolą i suszonymi pomidorami"
                - Zamiast "Sałatka z kurczakiem" napisz np. "Kolorowa sałatka z grillowanym kurczakiem, quinoa i sosem musztardowo-miodowym"
                - KAŻDA nazwa i opis potrawy muszą być szczegółowe i apetyczne
                
                Plan powinien obejmować TYLKO 1 dzień: ${day}.
                Dzień powinien zawierać ${mealsPerDay} posiłków (numerowanych od 1 do ${mealsPerDay}).
                
                Nazwy posiłków powinny być odpowiednio: Śniadanie, Drugie śniadanie, Obiad, Podwieczorek, Kolacja, Przekąska (w zależności od liczby posiłków).
                
                Dla każdego posiłku podaj:
                - Krótką nazwę (np. "Śniadanie", "Obiad")
                - Opis posiłku (KREATYWNA i SZCZEGÓŁOWA nazwa potrawy + krótki opis)
                - Listę składników wraz z gramaturą (WSZYSTKO W JĘZYKU POLSKIM)
                - Przybliżoną kaloryczność danego posiłku
                - Rozkład makroskładników (białko, węglowodany, tłuszcze) w gramach
                
                Zwróć plan WYŁĄCZNIE w formacie JSON zgodnie z poniższym schematem:
                
                {
                    "day": "${day}",
                    "meals": [
                        {
                            "mealNumber": 1,
                            "mealName": "Śniadanie",
                            "description": "Kreatywna i szczegółowa nazwa potrawy oraz krótki opis",
                            "ingredients": [
                                { "name": "Składnik1", "amount": "100g" },
                                { "name": "Składnik2", "amount": "50g" }
                            ],
                            "calories": 500,
                            "macros": {
                                "protein": "30g",
                                "carbs": "50g",
                                "fats": "15g"
                            }
                        },
                        {
                            "mealNumber": 2,
                            "mealName": "Drugie śniadanie",
                            ...
                        }
                        ...
                    ]
                }
                
                Pamiętaj, aby łączna kaloryczność dzienna była zgodna z celem kalorycznym, a proporcje makroskładników odpowiadały podanym wartościom.
                Zwróć WYŁĄCZNIE poprawny format JSON, bez dodatkowych wyjaśnień, komentarzy czy formatowania.
            `;

            // Call the Deepseek API to generate a meal plan for a single day
            console.log(`🔄 Calling Deepseek API for ${day} with timeout of ${currentTimeout / 1000} seconds`);
            const startTime = Date.now();

            // Create a promise that rejects after timeout
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error(`API request for ${day} timed out after ${currentTimeout / 1000} seconds`)), currentTimeout);
            });

            // Race the API call against the timeout
            const completion = await Promise.race([
                openai.chat.completions.create({
                    model: "deepseek-chat",
                    messages: [
                        {
                            role: "system",
                            content: "Jesteś kreatywnym polskim dietetykiem, który tworzy wyjątkowo zdrowe i zróżnicowane plany posiłków. Zawsze odpowiadasz po polsku i używasz tylko polskich nazw składników. Tworzysz unikalne, nietypowe i interesujące potrawy. Zwracasz tylko prawidłowy format JSON bez żadnych dodatkowych komentarzy."
                        },
                        { role: "user", content: promptText }
                    ]
                }),
                timeoutPromise
            ]) as DeepseekResponse;

            const endTime = Date.now();
            console.log(`✅ Deepseek API response for ${day} received in ${(endTime - startTime) / 1000} seconds`);

            // Extract the meal plan JSON from the response
            const mealPlanJson = completion.choices[0]?.message?.content;
            if (!mealPlanJson) {
                throw new Error(`Empty response from Deepseek API for ${day}`);
            }

            console.log(`📊 Raw API response for ${day}:`, mealPlanJson.substring(0, 100) + '...');

            // Parse and return the meal plan, or provide a fallback if parsing fails
            try {
                console.log(`🔍 Attempting to parse JSON response for ${day}...`);

                // Clean response: remove markdown code blocks if present
                let cleanedJson = mealPlanJson;

                // Check if response is wrapped in markdown code blocks
                if (mealPlanJson.trim().startsWith('```')) {
                    console.log('📝 Detected markdown code block, cleaning response...');
                    // Remove leading ```json or ``` and trailing ```
                    cleanedJson = mealPlanJson
                        .replace(/^```(?:json)?\s*/, '')  // Remove leading ```json or ```
                        .replace(/\s*```\s*$/, '');       // Remove trailing ```
                }

                const parsedMealPlan = JSON.parse(cleanedJson);
                console.log(`✅ Successfully parsed JSON response for ${day}`);

                // Validate the structure of the day's meal plan
                if (!parsedMealPlan.day || !Array.isArray(parsedMealPlan.meals)) {
                    throw new Error(`Invalid meal plan structure for ${day}: missing day or meals array`);
                }

                // Validate meals structure
                for (const meal of parsedMealPlan.meals) {
                    if (!meal.mealNumber || !meal.mealName || !Array.isArray(meal.ingredients)) {
                        throw new Error(`Invalid meal structure for ${day}: ${JSON.stringify(meal)}`);
                    }
                }

                // After successfully generating and parsing the meal plan, update with real nutrition data
                const updatedMealPlan = await parseMealPlanResponse(mealPlanJson, day);

                // Próbujemy wzbogacić plan o rzeczywiste wartości odżywcze, ale mamy plan awaryjny w przypadku błędów
                try {
                    console.log(`🔍 Próba pozyskania rzeczywistych wartości odżywczych dla ${day}...`);

                    // Najpierw sprawdźmy jednego składnika, żeby nie tracić czasu jeśli API jest niedostępne
                    const firstMeal = updatedMealPlan.meals[0];
                    if (firstMeal && Array.isArray(firstMeal.ingredients) && firstMeal.ingredients.length > 0) {
                        try {
                            const firstIngredient = firstMeal.ingredients[0];
                            console.log(`🔍 Testowe sprawdzenie dostępności API dla: ${firstIngredient.name}`);

                            const testData = await getNutritionForIngredients([firstIngredient]);

                            // Jeśli mamy dostęp do API, kontynuujemy normalne przetwarzanie
                            if (testData.success) {
                                console.log(`✅ API jest dostępne, kontynuuję pobieranie wartości odżywczych`);

                                // Przetwarzaj posiłki sekwencyjnie zamiast równolegle
                                for (let i = 0; i < updatedMealPlan.meals.length; i++) {
                                    const meal = updatedMealPlan.meals[i];
                                    if (Array.isArray(meal.ingredients) && meal.ingredients.length > 0) {
                                        console.log(`🔍 Pobieranie wartości odżywczych dla posiłku: ${meal.mealName}`);

                                        // Opóźnienie przed pobieraniem kolejnego posiłku
                                        if (i > 0) {
                                            console.log('⏱️ Krótka przerwa między pobieraniem danych dla kolejnych posiłków...');
                                            await sleep(1000);
                                        }

                                        try {
                                            // Pobieramy wartości odżywcze tylko dla pierwszych 3 składników
                                            const limitedIngredients = meal.ingredients.slice(0, 3);
                                            console.log(`ℹ️ Ograniczam pobieranie do ${limitedIngredients.length} głównych składników`);

                                            const nutritionData = await getNutritionForIngredients(limitedIngredients);

                                            if (nutritionData.success) {
                                                console.log(`✅ Znaleziono rzeczywiste wartości odżywcze dla ${meal.mealName}`);
                                                meal.calories = nutritionData.calories;
                                                meal.macros.protein = nutritionData.protein;
                                                meal.macros.carbs = nutritionData.carbs;
                                                meal.macros.fats = nutritionData.fats;
                                            }
                                        } catch (nutritionError) {
                                            console.error(`⚠️ Nie udało się pozyskać rzeczywistych wartości odżywczych dla ${meal.mealName}:`, nutritionError);
                                            // Kontynuujemy z pozostałymi posiłkami mimo błędu
                                        }
                                    }
                                }
                            } else {
                                console.log(`⚠️ API nie zwróciło wartości odżywczych, używam szacowanych danych`);
                                // API jest niedostępne, używamy szacowanych wartości
                                for (const meal of updatedMealPlan.meals) {
                                    if (Array.isArray(meal.ingredients) && meal.ingredients.length > 0) {
                                        const nutritionData = await getNutritionForIngredients(meal.ingredients);
                                        if (nutritionData.success) {
                                            meal.calories = nutritionData.calories;
                                            meal.macros.protein = nutritionData.protein;
                                            meal.macros.carbs = nutritionData.carbs;
                                            meal.macros.fats = nutritionData.fats;
                                        }
                                    }
                                }
                            }
                        } catch (testError) {
                            console.error(`❌ Błąd podczas testowania API:`, testError);
                            console.log(`⚠️ API wydaje się niedostępne, używam szacowanych danych`);

                            // API jest niedostępne, używamy szacowanych wartości
                            for (const meal of updatedMealPlan.meals) {
                                if (Array.isArray(meal.ingredients) && meal.ingredients.length > 0) {
                                    const nutritionData = await getNutritionForIngredients(meal.ingredients);
                                    if (nutritionData.success) {
                                        meal.calories = nutritionData.calories;
                                        meal.macros.protein = nutritionData.protein;
                                        meal.macros.carbs = nutritionData.carbs;
                                        meal.macros.fats = nutritionData.fats;
                                    }
                                }
                            }
                        }
                    }

                    console.log(`✅ Zakończono wzbogacanie danych żywieniowych dla ${day}`);
                } catch (enhancementError) {
                    console.error(`❌ Błąd podczas wzbogacania danych żywieniowych:`, enhancementError);
                    // Używamy danych szacowanych
                    console.log(`ℹ️ Używam szacowanych wartości odżywczych dla wszystkich posiłków`);
                    for (const meal of updatedMealPlan.meals) {
                        if (Array.isArray(meal.ingredients) && meal.ingredients.length > 0) {
                            const nutritionData = await getNutritionForIngredients(meal.ingredients);
                            if (nutritionData.success) {
                                meal.calories = nutritionData.calories;
                                meal.macros.protein = nutritionData.protein;
                                meal.macros.carbs = nutritionData.carbs;
                                meal.macros.fats = nutritionData.fats;
                            }
                        }
                    }
                }

                return updatedMealPlan;
            } catch (parseError) {
                console.error(`❌ Failed to parse meal plan JSON for ${day}:`, parseError);
                console.error(`🧪 Attempting to sanitize and fix JSON response for ${day}...`);

                // Try to extract JSON from response if it's wrapped in markdown or other text
                try {
                    // More advanced JSON extraction
                    console.log(`🔍 Attempting advanced JSON extraction for ${day}...`);

                    // Remove markdown formatting completely
                    let sanitizedContent = mealPlanJson
                        .replace(/^```(?:json)?\s*/g, '')  // Remove all occurrences of leading ```json or ```
                        .replace(/\s*```\s*$/g, '')        // Remove all occurrences of trailing ```
                        .trim();

                    // Find the outermost JSON object
                    const jsonRegex = /(\{[\s\S]*\})/g;
                    const matches = sanitizedContent.match(jsonRegex);

                    if (matches && matches.length > 0) {
                        // Try each potential JSON match, starting with the largest
                        const potentialJsons = matches.sort((a, b) => b.length - a.length);

                        for (const potentialJson of potentialJsons) {
                            try {
                                console.log(`🔍 Trying potential JSON match for ${day}...`);
                                const parsed = JSON.parse(potentialJson);

                                if (parsed.day && Array.isArray(parsed.meals)) {
                                    console.log(`✅ Successfully extracted and parsed valid JSON for ${day}`);
                                    return parsed as DailyMealPlan;
                                }
                            } catch (e) {
                                console.error(`⚠️ This potential JSON match for ${day} failed:`, (e as Error).message);
                                // Continue to the next potential match
                            }
                        }
                    }

                    // If we still couldn't parse it, try to fix common JSON syntax errors
                    console.log(`🔧 Attempting to fix JSON syntax for ${day}...`);
                    sanitizedContent = sanitizedContent
                        .replace(/,(\s*[\]}])/g, '$1')       // Remove trailing commas
                        .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?\s*:/g, '"$2":')  // Ensure property names are quoted
                        .replace(/:\s*'([^']*)'/g, ':"$1"'); // Replace single quotes with double quotes

                    try {
                        const fixedJson = JSON.parse(sanitizedContent);
                        if (fixedJson.day && Array.isArray(fixedJson.meals)) {
                            console.log(`✅ Successfully fixed and parsed JSON for ${day}`);
                            return fixedJson as DailyMealPlan;
                        }
                    } catch (e) {
                        console.error(`❌ Could not fix JSON syntax for ${day}:`, (e as Error).message);
                    }

                    throw new Error(`Could not extract or repair valid JSON from response for ${day}`);
                } catch (extractError) {
                    console.error(`❌ Failed to extract and parse JSON for ${day}:`, extractError);
                    throw extractError;
                }
            }
        } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));
            console.error(`❌ Attempt ${attempt} for ${day} failed:`, lastError.message);

            if (attempt < RETRY_CONFIG.maxRetries) {
                const backoffTime = Math.min(
                    currentTimeout * RETRY_CONFIG.backoffFactor,
                    RETRY_CONFIG.maxTimeout
                );
                console.log(`⏳ Waiting ${backoffTime / 1000}s before retry for ${day}...`);
                await sleep(backoffTime);
                currentTimeout = backoffTime;
            }
        }
    }

    throw new Error(`All attempts failed for ${day}`);
}

/**
 * Parse and validate a meal plan response from the API
 */
async function parseMealPlanResponse(mealPlanJson: string, day: string): Promise<DailyMealPlan> {
    console.log(`🔍 Attempting to parse JSON response for ${day}...`);

    // Clean response: remove markdown code blocks if present
    let cleanedJson = mealPlanJson;

    // Check if response is wrapped in markdown code blocks
    if (mealPlanJson.trim().startsWith('```')) {
        console.log('📝 Detected markdown code block, cleaning response...');
        // Remove leading ```json or ``` and trailing ```
        cleanedJson = mealPlanJson
            .replace(/^```(?:json)?\s*/, '')  // Remove leading ```json or ```
            .replace(/\s*```\s*$/, '');       // Remove trailing ```
    }

    try {
        const parsedMealPlan = JSON.parse(cleanedJson);
        console.log(`✅ Successfully parsed JSON response for ${day}`);

        // Validate the structure of the day's meal plan
        if (!parsedMealPlan.day || !Array.isArray(parsedMealPlan.meals)) {
            throw new Error(`Invalid meal plan structure for ${day}: missing day or meals array`);
        }

        // Validate meals structure
        for (const meal of parsedMealPlan.meals) {
            if (!meal.mealNumber || !meal.mealName || !Array.isArray(meal.ingredients)) {
                throw new Error(`Invalid meal structure for ${day}: ${JSON.stringify(meal)}`);
            }
        }

        return parsedMealPlan as DailyMealPlan;
    } catch (parseError) {
        console.error(`❌ Failed to parse meal plan JSON for ${day}:`, parseError);
        console.error(`🧪 Attempting to sanitize and fix JSON response for ${day}...`);

        // Try to extract JSON from response if it's wrapped in markdown or other text
        try {
            // More advanced JSON extraction
            console.log(`🔍 Attempting advanced JSON extraction for ${day}...`);

            // Remove markdown formatting completely
            let sanitizedContent = mealPlanJson
                .replace(/^```(?:json)?\s*/g, '')  // Remove all occurrences of leading ```json or ```
                .replace(/\s*```\s*$/g, '')        // Remove all occurrences of trailing ```
                .trim();

            // Find the outermost JSON object
            const jsonRegex = /(\{[\s\S]*\})/g;
            const matches = sanitizedContent.match(jsonRegex);

            if (matches && matches.length > 0) {
                // Try each potential JSON match, starting with the largest
                const potentialJsons = matches.sort((a, b) => b.length - a.length);

                for (const potentialJson of potentialJsons) {
                    try {
                        console.log(`🔍 Trying potential JSON match for ${day}...`);
                        const parsed = JSON.parse(potentialJson);

                        if (parsed.day && Array.isArray(parsed.meals)) {
                            console.log(`✅ Successfully extracted and parsed valid JSON for ${day}`);
                            return parsed as DailyMealPlan;
                        }
                    } catch (e) {
                        console.error(`⚠️ This potential JSON match for ${day} failed:`, (e as Error).message);
                        // Continue to the next potential match
                    }
                }
            }

            // If we still couldn't parse it, try to fix common JSON syntax errors
            console.log(`🔧 Attempting to fix JSON syntax for ${day}...`);
            sanitizedContent = sanitizedContent
                .replace(/,(\s*[\]}])/g, '$1')       // Remove trailing commas
                .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?\s*:/g, '"$2":')  // Ensure property names are quoted
                .replace(/:\s*'([^']*)'/g, ':"$1"'); // Replace single quotes with double quotes

            try {
                const fixedJson = JSON.parse(sanitizedContent);
                if (fixedJson.day && Array.isArray(fixedJson.meals)) {
                    console.log(`✅ Successfully fixed and parsed JSON for ${day}`);
                    return fixedJson as DailyMealPlan;
                }
            } catch (e) {
                console.error(`❌ Could not fix JSON syntax for ${day}:`, (e as Error).message);
            }

            throw new Error(`Could not extract or repair valid JSON from response for ${day}`);
        } catch (extractError) {
            console.error(`❌ Failed to extract and parse JSON for ${day}:`, extractError);
            throw extractError;
        }
    }
}

/**
 * Create a simple fallback meal plan for a single day if the API call fails
 */
function createFallbackDailyMealPlan(profile: UserProfile, day: string): DailyMealPlan {
    console.log(`🔄 Creating fallback meal plan for ${day}...`);
    const mealsPerDay = profile.eatingHabits?.mealsPerDay || 3;
    const targetCalories = profile.eatingHabits?.targetCalories || 2000;

    // Bardziej zróżnicowane fallbacki dla różnych dni
    const fallbackMeals: Record<string, string[]> = {
        'Poniedziałek': ['Owsianka z owocami', 'Kanapka z hummusem', 'Makaron z sosem pomidorowym', 'Jogurt z granolą', 'Sałatka z tofu'],
        'Wtorek': ['Jajecznica ze szpinakiem', 'Smoothie owocowe', 'Kasza gryczana z warzywami', 'Orzechy i owoce', 'Zupa krem z brokułów'],
        'Środa': ['Kanapki z awokado', 'Jogurt z miodem', 'Pierś z kurczaka z ryżem', 'Koktajl proteinowy', 'Placki warzywne'],
        'Czwartek': ['Placki owsiane', 'Bułka z szynką', 'Gulasz warzywny', 'Batony musli', 'Ryba z surówką'],
        'Piątek': ['Twarożek z warzywami', 'Koktajl zielony', 'Soczewica z warzywami', 'Mix bakaliowy', 'Omlet warzywny'],
        'Sobota': ['Naleśniki pełnoziarniste', 'Kanapka z łososiem', 'Zapiekanka ziemniaczana', 'Owoce i jogurt', 'Risotto warzywne'],
        'Niedziela': ['Szakszuka', 'Pudding chia', 'Pieczona karkówka z ziemniakami', 'Koktajl truskawkowy', 'Ciecierzyca z pomidorami']
    };

    // Wybierz odpowiednie fallbacki dla danego dnia lub użyj domyślnych
    const dayMeals = fallbackMeals[day] || ['Podstawowy posiłek śniadaniowy', 'Podstawowa przekąska', 'Podstawowy obiad', 'Podstawowy podwieczorek', 'Podstawowa kolacja'];

    // Create a simple fallback meal plan for one day
    const meals: Meal[] = Array.from({ length: mealsPerDay }, (_, index) => {
        const caloriesPerMeal = Math.round(targetCalories / mealsPerDay);
        const mealNameIndex = Math.min(index, MEAL_NAMES.length - 1);
        const mealDescription = dayMeals[index] || `Posiłek ${index + 1} (plan podstawowy)`;

        // Domyślne składniki odpowiednie dla danego typu posiłku
        const defaultIngredients = getDefaultIngredientsForMeal(MEAL_NAMES[mealNameIndex]);

        return {
            mealNumber: index + 1,
            mealName: MEAL_NAMES[mealNameIndex],
            description: mealDescription,
            ingredients: defaultIngredients,
            calories: caloriesPerMeal,
            macros: {
                protein: `${Math.round(caloriesPerMeal * 0.3 / 4)}g`,
                carbs: `${Math.round(caloriesPerMeal * 0.4 / 4)}g`,
                fats: `${Math.round(caloriesPerMeal * 0.3 / 9)}g`
            }
        };
    });

    console.log(`✅ Fallback meal plan for ${day} created`);
    return { day, meals };
}

/**
 * Get default ingredients for a specific meal type
 */
function getDefaultIngredientsForMeal(mealName: string): Ingredient[] {
    switch (mealName) {
        case 'Śniadanie':
            return [
                { name: "Chleb pełnoziarnisty", amount: "100g" },
                { name: "Masło", amount: "10g" },
                { name: "Ser żółty", amount: "30g" },
                { name: "Pomidor", amount: "100g" }
            ];
        case 'Drugie śniadanie':
            return [
                { name: "Jogurt naturalny", amount: "150g" },
                { name: "Płatki owsiane", amount: "30g" },
                { name: "Miód", amount: "10g" },
                { name: "Jabłko", amount: "150g" }
            ];
        case 'Obiad':
            return [
                { name: "Pierś z kurczaka", amount: "150g" },
                { name: "Ryż brązowy", amount: "100g" },
                { name: "Brokuł", amount: "150g" },
                { name: "Oliwa z oliwek", amount: "15ml" }
            ];
        case 'Podwieczorek':
            return [
                { name: "Orzechy włoskie", amount: "30g" },
                { name: "Banan", amount: "120g" }
            ];
        case 'Kolacja':
            return [
                { name: "Twaróg", amount: "150g" },
                { name: "Chleb żytni", amount: "60g" },
                { name: "Ogórek", amount: "100g" },
                { name: "Szczypiorek", amount: "5g" }
            ];
        case 'Przekąska':
            return [
                { name: "Jabłko", amount: "150g" },
                { name: "Migdały", amount: "15g" }
            ];
        default:
            return [
                { name: "Składnik podstawowy", amount: "100g" }
            ];
    }
}

/**
 * Create a simple fallback meal plan if the API call fails
 */
function createFallbackMealPlan(profile: UserProfile): WeeklyMealPlan {
    console.log('🔄 Creating fallback meal plan for the entire week...');
    const mealPlan: DailyMealPlan[] = DAYS_OF_WEEK.map(day =>
        createFallbackDailyMealPlan(profile, day)
    );

    console.log('✅ Fallback weekly meal plan created');
    return { mealPlan };
}

/**
 * Generate sample meal plan for testing
 */
export function generateSampleMealPlan(): Promise<WeeklyMealPlan> {
    // Sample profile for testing
    const sampleProfile: UserProfile = {
        userId: 1,
        age: 30,
        gender: 'male',
        weight: 75,
        height: 180,
        eatingHabits: {
            mealsPerDay: 4,
            targetCalories: 2200,
            macros: {
                protein: 30,
                carbs: 45,
                fats: 25
            }
        },
        dietaryRestrictions: ['gluten'],
        foodPreferences: {
            likes: ['chicken', 'rice', 'vegetables'],
            dislikes: ['fish'],
            intolerances: ['lactose']
        }
    };

    return generateWeeklyMealPlan(sampleProfile);
} 