import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '../../../../lib/auth';
import { getDb } from '../../../../lib/db';
import { searchMcDonaldsProducts, getNutritionForIngredients } from '../../../../lib/nutritionService';
import OpenAI from 'openai';

const openai = new OpenAI({
    baseURL: 'https://api.deepseek.com',
    apiKey: process.env.DEEPSEEK_API_KEY
});

export async function POST(request: NextRequest) {
    try {
        console.log('🔄 Rozpoczęcie aktualizacji posiłku');

        // Weryfikacja autentykacji
        const token = request.cookies.get('auth-token')?.value;
        if (!token) {
            console.log('❌ Brak tokenu autoryzacyjnego');
            return NextResponse.json({ error: 'Wymagane uwierzytelnienie' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload || !payload.sub) {
            console.log('❌ Nieprawidłowy token autoryzacyjny');
            return NextResponse.json({ error: 'Nieprawidłowy token' }, { status: 401 });
        }

        const userId = payload.sub;
        console.log(`✅ Uwierzytelniono użytkownika ID: ${userId}`);

        // Pobranie danych z żądania
        const { mealNumber, mealName, customRequest, dayIndex, mealIndex } = await request.json();

        if (!mealNumber || !mealName || !customRequest) {
            console.log('❌ Brak wymaganych pól w żądaniu');
            return NextResponse.json({ error: 'Brak wymaganych danych' }, { status: 400 });
        }

        console.log(`📝 Żądanie aktualizacji posiłku: ${mealName} (nr ${mealNumber})`);
        console.log(`📝 Opis żądania: ${customRequest}`);
        console.log(`📝 Indeksy - dzień: ${dayIndex}, posiłek: ${mealIndex}`);

        // Sprawdź, czy zapytanie dotyczy McDonald's
        let usedRealNutrition = false;
        let mcDonaldsProduct = null;

        // Szukamy produktów McDonald's w zapytaniu
        if (customRequest.toLowerCase().includes('mcdonald')) {
            console.log('🔍 Wykryto zapytanie dotyczące McDonald\'s, szukam rzeczywistych wartości odżywczych');
            mcDonaldsProduct = await searchMcDonaldsProducts(customRequest);

            if (mcDonaldsProduct && mcDonaldsProduct.success) {
                console.log('✅ Znaleziono wartości odżywcze dla produktu McDonald\'s');
                usedRealNutrition = true;
            }
        }

        // Generowanie nowego posiłku za pomocą AI
        console.log('🤖 Generowanie nowego posiłku przy użyciu AI');

        const completion = await openai.chat.completions.create({
            model: "deepseek-chat",
            messages: [
                {
                    role: "system",
                    content: `Jesteś kreatywnym polskim dietetykiem. Twoim zadaniem jest wygenerowanie pojedynczego posiłku zgodnie z żądaniem użytkownika.
                    
                    ZASADY:
                    1. Wszystkie nazwy, składniki i opisy MUSZĄ być w języku POLSKIM.
                    2. Generuj DOKŁADNIE to, o co prosi użytkownik.
                    3. Bądź KREATYWNY i SZCZEGÓŁOWY w nazwie i opisie posiłku.
                    4. Podaj dokładne ilości składników w gramach lub mililitrach.
                    5. Zwróć wyniki WYŁĄCZNIE w formacie JSON.`
                },
                {
                    role: "user",
                    content: `Wygeneruj posiłek ${mealName} zgodnie z moim opisem: "${customRequest}".
                    
                    Zwróć w formacie JSON zgodnie z poniższym schematem:
                    {
                        "mealNumber": ${mealNumber},
                        "mealName": "${mealName}",
                        "description": "Kreatywna i szczegółowa nazwa potrawy",
                        "ingredients": [
                            { "name": "Składnik1", "amount": "100g" },
                            { "name": "Składnik2", "amount": "50ml" }
                        ],
                        "calories": 500,
                        "macros": {
                            "protein": "30g",
                            "carbs": "50g",
                            "fats": "15g"
                        }
                    }
                    
                    Upewnij się, że wartości kaloryczne i makroskładniki są realistyczne dla danego posiłku.`
                }
            ]
        });

        const mealPlanJson = completion.choices[0]?.message?.content || '';
        console.log(`🔄 Otrzymano odpowiedź od AI: ${mealPlanJson.substring(0, 100)}...`);

        // Parsowanie odpowiedzi AI
        let meal;
        try {
            // Usuń znaki markdown, jeśli są obecne
            const cleanedJson = mealPlanJson
                .replace(/^```(?:json)?\s*/, '')
                .replace(/\s*```\s*$/, '');

            meal = JSON.parse(cleanedJson);
            console.log('✅ Pomyślnie sparsowano JSON odpowiedzi');
        } catch (error) {
            console.error('❌ Błąd podczas parsowania JSON:', error);
            return NextResponse.json({ error: 'Błąd podczas generowania posiłku' }, { status: 500 });
        }

        // Zastąp wartości odżywcze rzeczywistymi danymi z bazy jeśli są dostępne
        if (mcDonaldsProduct && mcDonaldsProduct.success) {
            console.log('📊 Zastępowanie wartości odżywczych rzeczywistymi danymi produktu McDonald\'s');
            meal.calories = mcDonaldsProduct.calories;
            meal.macros.protein = mcDonaldsProduct.protein;
            meal.macros.carbs = mcDonaldsProduct.carbs;
            meal.macros.fats = mcDonaldsProduct.fats;
            usedRealNutrition = true;
        } else {
            try {
                console.log('🔍 Próba pobrania rzeczywistych wartości odżywczych z Open Food Facts');

                // Najpierw sprawdzamy jednym składnikiem czy API działa
                if (meal.ingredients.length > 0) {
                    const firstIngredient = meal.ingredients[0];
                    console.log(`🔍 Testowe sprawdzenie dostępności API dla: ${firstIngredient.name}`);

                    try {
                        const testData = await getNutritionForIngredients([firstIngredient]);

                        // Jeśli API działa, pobieramy dane dla wszystkich (lub ograniczonej liczby) składników
                        if (testData.success) {
                            console.log(`✅ API jest dostępne, kontynuuję pobieranie wartości odżywczych`);

                            // Pobieramy wartości odżywcze tylko dla pierwszych 3 składników, aby ograniczyć liczbę zapytań
                            const limitedIngredients = meal.ingredients.slice(0, 3);
                            console.log(`ℹ️ Ograniczam pobieranie do ${limitedIngredients.length} głównych składników`);

                            const nutritionData = await getNutritionForIngredients(limitedIngredients);

                            if (nutritionData.success) {
                                console.log('✅ Znaleziono rzeczywiste wartości odżywcze');
                                meal.calories = nutritionData.calories;
                                meal.macros.protein = nutritionData.protein;
                                meal.macros.carbs = nutritionData.carbs;
                                meal.macros.fats = nutritionData.fats;
                                usedRealNutrition = true;
                            }
                        } else {
                            // API niedostępne lub nie zwróciło danych - używamy szacowanych wartości
                            console.log('⚠️ API nie zwróciło wartości odżywczych, używam szacowanych danych');
                            const nutritionData = await getNutritionForIngredients(meal.ingredients);
                            if (nutritionData.success) {
                                meal.calories = nutritionData.calories;
                                meal.macros.protein = nutritionData.protein;
                                meal.macros.carbs = nutritionData.carbs;
                                meal.macros.fats = nutritionData.fats;
                                usedRealNutrition = false;
                            }
                        }
                    } catch (testError) {
                        console.error('❌ Błąd podczas testowania API:', testError);
                        // API niedostępne - używamy szacowanych wartości
                        console.log('⚠️ API wydaje się niedostępne, używam szacowanych danych');
                        const nutritionData = await getNutritionForIngredients(meal.ingredients);
                        if (nutritionData.success) {
                            meal.calories = nutritionData.calories;
                            meal.macros.protein = nutritionData.protein;
                            meal.macros.carbs = nutritionData.carbs;
                            meal.macros.fats = nutritionData.fats;
                            usedRealNutrition = false;
                        }
                    }
                }
            } catch (nutritionError) {
                console.error('⚠️ Nie udało się pobrać wartości odżywczych:', nutritionError);
                // Kontynuujemy z wartościami wygenerowanymi przez AI
            }
        }

        // Pobierz dane użytkownika z bazy danych
        const db = getDb();

        // Sprawdzamy czy użytkownik ma plan posiłków
        const profile = db.getUserProfile(userId);

        if (!profile || !profile.mealPlan || !profile.mealPlan.plan) {
            console.log('❌ Brak planu posiłków dla użytkownika');
            return NextResponse.json({ error: 'Brak planu posiłków' }, { status: 404 });
        }

        // Jeśli mamy dayIndex i mealIndex, to aktualizujemy konkretny posiłek w planie
        if (typeof dayIndex === 'number' && typeof mealIndex === 'number') {
            console.log(`📝 Aktualizacja posiłku w planie - dzień: ${dayIndex}, posiłek: ${mealIndex}`);

            // Sprawdź, czy indeksy są prawidłowe
            if (dayIndex >= 0 && dayIndex < profile.mealPlan.plan.length) {
                const day = profile.mealPlan.plan[dayIndex];

                if (mealIndex >= 0 && mealIndex < day.meals.length) {
                    // Aktualizuj posiłek w planie użytkownika
                    profile.mealPlan.plan[dayIndex].meals[mealIndex] = {
                        ...meal,
                        mealNumber: profile.mealPlan.plan[dayIndex].meals[mealIndex].mealNumber // Zachowaj oryginalny numer posiłku
                    };

                    // Zapisz zaktualizowany profil
                    db.createOrUpdateUserProfile(profile);
                    console.log('✅ Zaktualizowano posiłek w planie użytkownika');
                }
            }
        }

        // Zwróć zaktualizowany posiłek
        let message = 'Posiłek zaktualizowany pomyślnie';
        if (usedRealNutrition) {
            message = 'Posiłek zaktualizowany pomyślnie z rzeczywistymi wartościami odżywczymi';
        }

        console.log('✅ Ukończono aktualizację posiłku');
        return NextResponse.json({
            meal,
            message
        });

    } catch (error) {
        console.error('❌ Błąd podczas aktualizacji posiłku:', error);
        return NextResponse.json({
            error: error instanceof Error ? error.message : 'Wystąpił nieznany błąd'
        }, { status: 500 });
    }
} 