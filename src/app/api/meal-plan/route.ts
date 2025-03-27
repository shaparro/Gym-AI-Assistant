import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { generateWeeklyMealPlan } from '@/lib/mealPlanGenerator';
import { searchMcDonaldsProducts, getNutritionForIngredients } from '@/lib/nutritionService';
import { Ingredient } from '@/lib/types';

export const runtime = 'nodejs';

// Helper function to validate user authentication
function getUserIdFromRequest(request: NextRequest): number | null {
    const token = request.cookies.get('auth-token')?.value;
    console.log('🔑 Auth token present:', !!token);
    if (token) {
        console.log('🔑 Auth token first 20 chars:', token.substring(0, 20) + '...');
    }

    if (!token) return null;

    const payload = verifyToken(token);
    console.log('🔑 Token verification result:', !!payload);
    if (payload) {
        console.log('🔑 User ID from token:', payload.sub);
    }

    if (!payload) return null;

    return payload.sub;
}

// GET meal plan for the authenticated user
export async function GET(request: NextRequest) {
    console.log('📥 Received meal plan request');
    const requestId = Date.now().toString();
    console.log(`🆔 Request ID: ${requestId}`);

    try {
        console.log('🔐 Authenticating user...');
        const userId = getUserIdFromRequest(request);

        if (!userId) {
            console.log('❌ Authentication failed: Unauthorized');
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        console.log(`✅ User authenticated. User ID: ${userId}`);
        console.log('🔍 Fetching user profile...');

        const db = getDb();
        const profile = db.getUserProfile(userId);

        if (!profile) {
            console.log('❌ Profile not found for user');
            return NextResponse.json({ error: 'Profile not found, please complete your profile first' }, { status: 404 });
        }

        console.log('✅ User profile fetched successfully');
        console.log(`📊 Profile data summary: ${profile.age} years, ${profile.gender}, ${profile.weight}kg, ${profile.height}cm`);
        console.log(`🍽️ Diet preferences: ${profile.eatingHabits?.mealsPerDay} meals/day, ${profile.eatingHabits?.targetCalories} calories`);

        // Check if the user already has a meal plan in their profile
        if (profile.mealPlan && profile.mealPlan.plan && profile.mealPlan.plan.length > 0) {
            console.log('📋 User already has a meal plan saved in profile');
            console.log(`📅 Meal plan was last updated: ${profile.mealPlan.lastUpdated}`);

            // Return the saved meal plan
            return NextResponse.json({
                mealPlan: profile.mealPlan.plan,
                lastUpdated: profile.mealPlan.lastUpdated
            }, { status: 200 });
        }

        // Generate meal plan based on user profile using Deepseek API
        try {
            console.log('🔄 Generating meal plan using Deepseek API...');
            console.log(`⏱️ Request ${requestId}: Starting meal plan generation`);
            const startTime = Date.now();

            const mealPlan = await generateWeeklyMealPlan(profile);

            const endTime = Date.now();
            console.log(`⏱️ Request ${requestId}: Meal plan generation completed in ${(endTime - startTime) / 1000} seconds`);

            // Validate meal plan structure
            if (!mealPlan.mealPlan || !Array.isArray(mealPlan.mealPlan) || mealPlan.mealPlan.length === 0) {
                console.error('❌ Generated meal plan has invalid structure');
                return NextResponse.json({ error: 'Generated meal plan has invalid structure' }, { status: 500 });
            }

            console.log('✅ Meal plan generated and validated successfully');

            // Save meal plan to user profile
            console.log('💾 Saving meal plan to user profile...');
            const now = new Date().toISOString();

            // Update the profile with the meal plan
            const updatedProfile = {
                ...profile,
                mealPlan: {
                    plan: mealPlan.mealPlan,
                    lastUpdated: now
                }
            };

            // Save the updated profile
            db.createOrUpdateUserProfile(updatedProfile);
            console.log('✅ Meal plan saved to user profile');

            console.log(`📤 Returning meal plan with ${mealPlan.mealPlan.length} days`);
            return NextResponse.json({
                mealPlan: mealPlan.mealPlan,
                lastUpdated: now
            }, { status: 200 });
        } catch (error: any) {
            console.error('❌ Error generating meal plan with Deepseek API:', error);
            return NextResponse.json({ error: 'Failed to generate meal plan: ' + error.message }, { status: 500 });
        }
    } catch (error) {
        console.error('❌ Error in meal plan API:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// PATCH to update a single meal in the plan
export async function PATCH(request: NextRequest) {
    console.log('📥 Received meal update request');

    try {
        // Authenticate user
        const userId = getUserIdFromRequest(request);
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get the user profile
        const db = getDb();
        const profile = db.getUserProfile(userId);

        if (!profile) {
            return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
        }

        if (!profile.mealPlan || !profile.mealPlan.plan || profile.mealPlan.plan.length === 0) {
            return NextResponse.json({ error: 'No meal plan found in profile' }, { status: 404 });
        }

        // Parse the request body to get the meal update info
        const updateData = await request.json();
        const {
            dayIndex,
            mealIndex,
            customRequest,
            replaceEntireMeal = false
        } = updateData;

        // Validate required fields
        if (dayIndex === undefined || mealIndex === undefined || !customRequest) {
            return NextResponse.json({
                error: 'Missing required fields: dayIndex, mealIndex, and customRequest are required'
            }, { status: 400 });
        }

        // Validate day and meal indexes
        if (dayIndex < 0 || dayIndex >= profile.mealPlan.plan.length) {
            return NextResponse.json({ error: 'Invalid day index' }, { status: 400 });
        }

        const day = profile.mealPlan.plan[dayIndex];

        if (mealIndex < 0 || mealIndex >= day.meals.length) {
            return NextResponse.json({ error: 'Invalid meal index' }, { status: 400 });
        }

        // Get the meal to be updated
        const mealToUpdate = day.meals[mealIndex];
        console.log(`🍽️ Updating meal: ${day.day}, ${mealToUpdate.mealName}`);
        console.log(`🔄 Custom request: ${customRequest}`);

        // Sprawdź, czy zapytanie dotyczy McDonald's - jeśli tak, użyj naszej bazy danych McDonalda
        const mcDonaldsNutrition = await searchMcDonaldsProducts(customRequest);
        let useCustomNutrition = false;
        let customCalories = 0;
        let customProtein = '0g';
        let customCarbs = '0g';
        let customFats = '0g';

        if (mcDonaldsNutrition) {
            console.log('🍔 Znaleziono dane McDonald\'s, używam rzeczywistych wartości odżywczych');
            useCustomNutrition = true;
            customCalories = mcDonaldsNutrition.calories;
            customProtein = mcDonaldsNutrition.protein;
            customCarbs = mcDonaldsNutrition.carbs;
            customFats = mcDonaldsNutrition.fats;
        }

        try {
            // Generate a new meal based on the custom request
            console.log('🔄 Generating single meal replacement...');

            // Extract user preferences relevant to meals
            const mealsPerDay = profile.eatingHabits?.mealsPerDay || 3;
            const targetCalories = profile.eatingHabits?.targetCalories || 2000;
            const caloriesPerMeal = useCustomNutrition ? customCalories : Math.round(targetCalories / mealsPerDay);
            const macros = profile.eatingHabits?.macros || { protein: 30, carbs: 40, fats: 30 };
            const dietaryRestrictions = profile.dietaryRestrictions || [];
            const foodPreferences = profile.foodPreferences || { likes: [], dislikes: [], intolerances: [] };

            // Create a custom prompt for a single meal
            const promptText = `
                Jesteś asystentem dietetycznym. Stwórz pojedynczy posiłek typu ${mealToUpdate.mealName} na podstawie poniższych wymagań i preferencji:
                
                Szczegółowe życzenie użytkownika: "${customRequest}"
                
                Dane profilu użytkownika:
                - Liczba posiłków dziennie: ${mealsPerDay}
                - Docelowa ilość kalorii dla tego posiłku: około ${caloriesPerMeal} kcal
                - Rozkład makroskładników: Białko: ${macros.protein}%, Węglowodany: ${macros.carbs}%, Tłuszcze: ${macros.fats}%
                - Ograniczenia dietetyczne: ${dietaryRestrictions.length > 0 ? dietaryRestrictions.join(', ') : 'brak'}
                - Preferowane produkty: ${foodPreferences.likes && foodPreferences.likes.length > 0 ? foodPreferences.likes.join(', ') : 'brak szczególnych preferencji'}
                - Nielubiane produkty: ${foodPreferences.dislikes && foodPreferences.dislikes.length > 0 ? foodPreferences.dislikes.join(', ') : 'brak'}
                - Nietolerancje pokarmowe: ${foodPreferences.intolerances && foodPreferences.intolerances.length > 0 ? foodPreferences.intolerances.join(', ') : 'brak'}
                
                WAŻNE WYTYCZNE:
                1. Uwzględnij szczegółowe życzenie użytkownika przy tworzeniu posiłku.
                2. Wszystkie nazwy, składniki i opisy muszą być w języku POLSKIM.
                3. Dostosuj proporcje makroskładników do celów użytkownika.
                4. Podaj DOKŁADNE ilości składników w gramach lub mililitrach.
                
                Zwróć posiłek WYŁĄCZNIE w formacie JSON zgodnie z poniższym schematem:
                
                {
                    "mealNumber": ${mealToUpdate.mealNumber},
                    "mealName": "${mealToUpdate.mealName}",
                    "description": "Kreatywna nazwa potrawy i krótki opis",
                    "ingredients": [
                        { "name": "Składnik1", "amount": "100g" },
                        { "name": "Składnik2", "amount": "50g" }
                    ],
                    "calories": ${useCustomNutrition ? customCalories : 'PODAJ_WARTOŚĆ'},
                    "macros": {
                        "protein": "${useCustomNutrition ? customProtein : 'PODAJ_WARTOŚĆ'}",
                        "carbs": "${useCustomNutrition ? customCarbs : 'PODAJ_WARTOŚĆ'}",
                        "fats": "${useCustomNutrition ? customFats : 'PODAJ_WARTOŚĆ'}"
                    }
                }
                
                ${useCustomNutrition ? 'UWAGA: Proszę użyj dokładnie podanych wartości dla kalorii i makroskładników!' : ''}
                
                Zwróć WYŁĄCZNIE poprawny format JSON, bez dodatkowych wyjaśnień, komentarzy czy formatowania.
            `;

            // Call the Deepseek API to generate a single meal
            console.log(`🔄 Calling Deepseek API to generate a single meal...`);

            // Import OpenAI dynamically to avoid server-side issues
            const { default: OpenAI } = await import("openai");

            const openai = new OpenAI({
                baseURL: 'https://api.deepseek.com',
                apiKey: process.env.DEEPSEEK_API_KEY
            });

            const response = await openai.chat.completions.create({
                model: "deepseek-chat",
                messages: [
                    {
                        role: "system",
                        content: "Jesteś polskim dietetykiem, który tworzy zdrowe i różnorodne posiłki. Zawsze odpowiadasz po polsku i używasz polskich nazw składników. Zwracasz tylko prawidłowy format JSON bez żadnych dodatkowych komentarzy."
                    },
                    { role: "user", content: promptText }
                ]
            });

            // Extract and parse the meal JSON
            const mealJson = response.choices[0]?.message?.content;
            if (!mealJson) {
                throw new Error('Empty response from Deepseek API');
            }

            console.log('📝 Raw API response:', mealJson);

            // Clean and parse the JSON response
            let cleanedJson = mealJson;
            if (mealJson.trim().startsWith('```')) {
                cleanedJson = mealJson
                    .replace(/^```(?:json)?\s*/, '')
                    .replace(/\s*```\s*$/, '');
            }

            const newMeal = JSON.parse(cleanedJson);
            console.log('✅ Successfully parsed new meal data');

            // Jeśli nie używamy własnych wartości odżywczych, spróbuj pozyskać je z bazy danych
            if (!useCustomNutrition && Array.isArray(newMeal.ingredients)) {
                console.log('🔍 Próba pozyskania rzeczywistych wartości odżywczych z bazy Open Food Facts...');

                try {
                    const ingredients = newMeal.ingredients as Ingredient[];
                    const nutritionData = await getNutritionForIngredients(ingredients);

                    if (nutritionData.success) {
                        console.log('✅ Znaleziono rzeczywiste wartości odżywcze w bazie Open Food Facts');
                        newMeal.calories = nutritionData.calories;
                        newMeal.macros.protein = nutritionData.protein;
                        newMeal.macros.carbs = nutritionData.carbs;
                        newMeal.macros.fats = nutritionData.fats;
                    }
                } catch (nutritionError) {
                    console.error('⚠️ Nie udało się pozyskać rzeczywistych wartości odżywczych:', nutritionError);
                    // Użyj wartości wygenerowanych przez AI
                }
            }

            // Update the meal plan with the new meal
            profile.mealPlan.plan[dayIndex].meals[mealIndex] = newMeal;
            profile.mealPlan.lastUpdated = new Date().toISOString();

            // Save the updated profile
            db.createOrUpdateUserProfile(profile);
            console.log('✅ Updated meal saved to user profile');

            // Return the updated meal
            return NextResponse.json({
                success: true,
                meal: newMeal,
                message: useCustomNutrition
                    ? 'Posiłek zaktualizowany z rzeczywistymi wartościami odżywczymi z McDonald\'s'
                    : 'Posiłek zaktualizowany pomyślnie'
            }, { status: 200 });

        } catch (error: any) {
            console.error('❌ Error generating updated meal:', error);
            return NextResponse.json({
                error: 'Failed to update meal: ' + (error.message || 'Unknown error')
            }, { status: 500 });
        }
    } catch (error: any) {
        console.error('❌ Error in meal update API:', error);
        return NextResponse.json({
            error: 'Internal server error: ' + (error.message || 'Unknown error')
        }, { status: 500 });
    }
}

/**
 * Endpoint PUT do aktualizacji całego planu posiłków
 */
export async function PUT(request: NextRequest) {
    try {
        console.log('🔄 Rozpoczęcie aktualizacji całego planu posiłków');

        // Weryfikacja autentykacji
        const userId = getUserIdFromRequest(request);
        if (!userId) {
            return NextResponse.json({ error: 'Wymagane uwierzytelnienie' }, { status: 401 });
        }

        console.log(`✅ Użytkownik uwierzytelniony: ${userId}`);

        // Pobranie danych z żądania
        const data = await request.json();

        if (!data.mealPlan || !Array.isArray(data.mealPlan)) {
            console.log('❌ Nieprawidłowe dane planu posiłków w żądaniu');
            return NextResponse.json({ error: 'Nieprawidłowe dane planu posiłków' }, { status: 400 });
        }

        // Pobierz bieżący profil użytkownika
        const db = getDb();
        const profile = db.getUserProfile(userId);

        if (!profile) {
            console.log(`❌ Nie znaleziono profilu użytkownika o ID: ${userId}`);
            return NextResponse.json({ error: 'Nie znaleziono użytkownika' }, { status: 404 });
        }

        // Aktualizuj profil użytkownika z nowym planem posiłków
        const now = new Date().toISOString();
        const updatedProfile = {
            ...profile,
            mealPlan: {
                plan: data.mealPlan,
                lastUpdated: now
            }
        };

        // Zapisz zaktualizowany profil
        db.createOrUpdateUserProfile(updatedProfile);

        console.log(`✅ Zaktualizowano plan posiłków dla użytkownika ID: ${userId}`);
        return NextResponse.json({
            success: true,
            message: 'Plan posiłków zaktualizowany pomyślnie',
            lastUpdated: now
        });

    } catch (error) {
        console.error('❌ Błąd podczas aktualizacji planu posiłków:', error);
        return NextResponse.json({
            error: error instanceof Error ? error.message : 'Wystąpił nieznany błąd'
        }, { status: 500 });
    }
} 