import { Ingredient } from './types';

/**
 * Usługa do pobierania rzeczywistych danych żywieniowych z bazy Open Food Facts
 */

interface NutritionData {
    calories: number;
    protein: string;
    carbs: string;
    fats: string;
    success: boolean;
}

interface FoodProduct {
    product_name: string;
    nutriments: {
        'energy-kcal_100g'?: number;
        'energy-kcal_serving'?: number;
        'energy-kcal'?: number;
        'energy_100g'?: number;
        'energy_serving'?: number;
        'proteins_100g'?: number;
        'proteins_serving'?: number;
        'carbohydrates_100g'?: number;
        'carbohydrates_serving'?: number;
        'fat_100g'?: number;
        'fat_serving'?: number;
    };
    serving_size?: string;
    serving_quantity?: number;
}

// Stan usługi - czy API jest dostępne
let isApiAvailable = true;
let apiFailureCount = 0;
const MAX_FAILURES_BEFORE_OFFLINE = 3;
const API_HEALTH_CHECK_INTERVAL = 1000 * 60 * 5; // 5 minut
let lastApiHealthCheck = 0;

// Cache dla wyników wyszukiwania, aby uniknąć powtarzających się zapytań
const searchCache: Record<string, FoodProduct[]> = {};

// Cache dla produktów wg kodu kreskowego
const barcodeCache: Record<string, FoodProduct | null> = {};

// Cache dla wartości odżywczych składników
const ingredientCache: Record<string, NutritionData> = {};

// Kontrola częstotliwości zapytań
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1000; // 1 sekunda między zapytaniami

/**
 * Funkcja pomocnicza do oczekiwania określonej liczby milisekund
 */
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Funkcja pomocnicza do zapewnienia minimalnego odstępu między zapytaniami
 */
async function ensureRequestInterval(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;

    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
        const waitTime = MIN_REQUEST_INTERVAL - timeSinceLastRequest;
        console.log(`⏱️ Czekam ${waitTime}ms przed wysłaniem kolejnego zapytania do API`);
        await sleep(waitTime);
    }

    lastRequestTime = Date.now();
}

/**
 * Sprawdza czy API Open Food Facts jest dostępne
 */
async function checkApiHealth(): Promise<boolean> {
    const now = Date.now();
    // Nie sprawdzaj zdrowia API zbyt często
    if (now - lastApiHealthCheck < API_HEALTH_CHECK_INTERVAL) {
        return isApiAvailable;
    }

    lastApiHealthCheck = now;

    try {
        console.log('🔍 Sprawdzam dostępność API Open Food Facts...');

        // Używamy fetch z timeoutem, aby nie czekać zbyt długo
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 sekund timeout

        const response = await fetch('https://world.openfoodfacts.org/api/v0/product/737628064502.json', {
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (response.ok) {
            console.log('✅ API Open Food Facts jest dostępne');
            isApiAvailable = true;
            apiFailureCount = 0;
            return true;
        } else {
            console.warn(`⚠️ API Open Food Facts zwróciło błąd: ${response.status} ${response.statusText}`);
            apiFailureCount++;

            if (apiFailureCount >= MAX_FAILURES_BEFORE_OFFLINE) {
                console.error('❌ API Open Food Facts uznane za niedostępne po wielu błędach');
                isApiAvailable = false;
            }

            return isApiAvailable;
        }
    } catch (error) {
        console.error('❌ Błąd podczas sprawdzania API Open Food Facts:', error);
        apiFailureCount++;

        if (apiFailureCount >= MAX_FAILURES_BEFORE_OFFLINE) {
            console.error('❌ API Open Food Facts uznane za niedostępne po wielu błędach');
            isApiAvailable = false;
        }

        return isApiAvailable;
    }
}

/**
 * Szuka produktu spożywczego w bazie Open Food Facts
 */
export async function searchFood(query: string, locale: string = 'pl'): Promise<FoodProduct[]> {
    // Sprawdź cache
    const cacheKey = `${query}-${locale}`;
    if (searchCache[cacheKey]) {
        console.log(`🔍 Używam wyników z cache dla "${query}"`);
        return searchCache[cacheKey];
    }

    // Sprawdź czy API jest dostępne
    if (!isApiAvailable) {
        console.log(`⚠️ API Open Food Facts jest niedostępne, używam danych mockowych dla "${query}"`);
        const mockProducts = getMockProducts(query);
        searchCache[cacheKey] = mockProducts;
        return mockProducts;
    }

    // Przed każdym nowym zapytaniem sprawdź zdrowie API
    await checkApiHealth();
    if (!isApiAvailable) {
        console.log(`⚠️ API Open Food Facts jest niedostępne, używam danych mockowych dla "${query}"`);
        const mockProducts = getMockProducts(query);
        searchCache[cacheKey] = mockProducts;
        return mockProducts;
    }

    try {
        // Implementacja mechanizmu ponownych prób
        const maxRetries = 2; // zmniejszam liczbę prób, żeby szybciej przejść do trybu offline
        let retryCount = 0;
        let lastError;

        while (retryCount < maxRetries) {
            try {
                await ensureRequestInterval();

                const apiUrl = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&lc=${locale}`;

                console.log(`🔍 Wyszukiwanie produktu "${query}" w bazie Open Food Facts (próba ${retryCount + 1}/${maxRetries})`);

                // Dodajemy timeout do fetch
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 sekund timeout

                const response = await fetch(apiUrl, {
                    signal: controller.signal
                });

                clearTimeout(timeoutId);

                if (response.status === 429) {
                    // Too Many Requests - poczekaj dłużej przed kolejną próbą
                    const waitTime = (retryCount + 1) * 2000; // 2, 4 sekund
                    console.log(`⚠️ Limit zapytań API osiągnięty, czekam ${waitTime / 1000}s przed ponowną próbą...`);
                    await sleep(waitTime);
                    retryCount++;
                    continue;
                }

                if (!response.ok) {
                    throw new Error(`Błąd API: ${response.status} ${response.statusText}`);
                }

                const data = await response.json();
                console.log(`✅ Znaleziono ${data.products?.length || 0} produktów dla zapytania "${query}"`);

                // Zapisz w cache
                searchCache[cacheKey] = data.products || [];
                return searchCache[cacheKey];
            } catch (error) {
                lastError = error;

                if (retryCount < maxRetries - 1) {
                    const waitTime = (retryCount + 1) * 2000;
                    console.log(`⚠️ Błąd podczas wyszukiwania, ponawiam za ${waitTime / 1000}s...`, error);
                    await sleep(waitTime);
                }

                retryCount++;
            }
        }

        // Jeśli wszystkie próby nie powiodły się
        console.error('❌ Wszystkie próby wyszukiwania nie powiodły się:', lastError);
        apiFailureCount++;

        if (apiFailureCount >= MAX_FAILURES_BEFORE_OFFLINE) {
            console.error('❌ Przełączam w tryb offline po wielu błędach API');
            isApiAvailable = false;
        }

        // Zwróć dane mockowe
        console.log(`ℹ️ Używam danych mockowych dla "${query}" po niepowodzeniu zapytań`);
        const mockProducts = getMockProducts(query);
        searchCache[cacheKey] = mockProducts;
        return mockProducts;
    } catch (error) {
        console.error('❌ Błąd podczas wyszukiwania w Open Food Facts:', error);
        apiFailureCount++;

        if (apiFailureCount >= MAX_FAILURES_BEFORE_OFFLINE) {
            console.error('❌ Przełączam w tryb offline po błędzie API');
            isApiAvailable = false;
        }

        // Zwróć dane mockowe
        console.log(`ℹ️ Używam danych mockowych dla "${query}" po błędzie`);
        const mockProducts = getMockProducts(query);
        searchCache[cacheKey] = mockProducts;
        return mockProducts;
    }
}

/**
 * Tworzy mocka produktów dla danego zapytania
 */
function getMockProducts(query: string): FoodProduct[] {
    const lowercaseQuery = query.toLowerCase();

    // Podstawowe wartości makroskładników na 100g w zależności od typu produktu
    let proteins = 5;
    let carbs = 15;
    let fats = 5;
    let energy = 150;

    // Dostosuj makroskładniki w zależności od typu produktu
    if (lowercaseQuery.includes('mięso') || lowercaseQuery.includes('kurczak') ||
        lowercaseQuery.includes('indyk') || lowercaseQuery.includes('wołow') ||
        lowercaseQuery.includes('wieprz')) {
        proteins = 25;
        carbs = 0;
        fats = 10;
        energy = 200;
    } else if (lowercaseQuery.includes('ryb') || lowercaseQuery.includes('łosoś') ||
        lowercaseQuery.includes('tuńczyk')) {
        proteins = 20;
        carbs = 0;
        fats = 8;
        energy = 180;
    } else if (lowercaseQuery.includes('ser') || lowercaseQuery.includes('mleko') ||
        lowercaseQuery.includes('jogurt') || lowercaseQuery.includes('twaróg')) {
        proteins = 12;
        carbs = 4;
        fats = 5;
        energy = 110;
    } else if (lowercaseQuery.includes('jaj')) {
        proteins = 12;
        carbs = 1;
        fats = 10;
        energy = 150;
    } else if (lowercaseQuery.includes('płatki') || lowercaseQuery.includes('owsi')) {
        proteins = 12;
        carbs = 60;
        fats = 8;
        energy = 350;
    } else if (lowercaseQuery.includes('ryż') || lowercaseQuery.includes('makaron') ||
        lowercaseQuery.includes('kasza')) {
        proteins = 8;
        carbs = 70;
        fats = 2;
        energy = 350;
    } else if (lowercaseQuery.includes('chleb') || lowercaseQuery.includes('bułk')) {
        proteins = 10;
        carbs = 50;
        fats = 3;
        energy = 250;
    } else if (lowercaseQuery.includes('owoce') || lowercaseQuery.includes('jabłk') ||
        lowercaseQuery.includes('banan') || lowercaseQuery.includes('gruszk')) {
        proteins = 1;
        carbs = 20;
        fats = 0;
        energy = 80;
    } else if (lowercaseQuery.includes('warzywa') || lowercaseQuery.includes('pomidor') ||
        lowercaseQuery.includes('ogórek') || lowercaseQuery.includes('papryka') ||
        lowercaseQuery.includes('brokuł') || lowercaseQuery.includes('dyni')) {
        proteins = 2;
        carbs = 5;
        fats = 0;
        energy = 30;
    } else if (lowercaseQuery.includes('olej') || lowercaseQuery.includes('oliwa') ||
        lowercaseQuery.includes('masło')) {
        proteins = 0;
        carbs = 0;
        fats = 99;
        energy = 900;
    }

    return [{
        product_name: query,
        nutriments: {
            'energy-kcal_100g': energy,
            'proteins_100g': proteins,
            'carbohydrates_100g': carbs,
            'fat_100g': fats
        }
    }];
}

/**
 * Pobiera szczegółowe informacje o produkcie po kodzie kreskowym
 */
export async function getFoodByBarcode(barcode: string): Promise<FoodProduct | null> {
    // Sprawdź cache
    if (barcodeCache[barcode] !== undefined) {
        console.log(`🔍 Używam danych z cache dla kodu ${barcode}`);
        return barcodeCache[barcode];
    }

    // Sprawdź czy API jest dostępne
    if (!isApiAvailable) {
        console.log(`⚠️ API Open Food Facts jest niedostępne, zwracam null dla kodu ${barcode}`);
        barcodeCache[barcode] = null;
        return null;
    }

    try {
        await ensureRequestInterval();

        // Dodajemy timeout do fetch
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 sekund timeout

        const apiUrl = `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`;

        console.log(`🔍 Pobieranie produktu o kodzie ${barcode} z Open Food Facts`);
        const response = await fetch(apiUrl, {
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (response.status === 429) {
            // Too Many Requests - spróbuj ponownie za chwilę
            console.log('⚠️ Limit zapytań API osiągnięty, czekam 2s przed ponowną próbą...');
            await sleep(2000);
            return getFoodByBarcode(barcode);
        }

        if (!response.ok) {
            throw new Error(`Błąd API: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        if (data.status === 1) {
            console.log(`✅ Znaleziono produkt: ${data.product?.product_name}`);
            // Zapisz w cache
            barcodeCache[barcode] = data.product;
            return data.product;
        } else {
            console.log(`❌ Nie znaleziono produktu o kodzie ${barcode}`);
            // Zapisz w cache
            barcodeCache[barcode] = null;
            return null;
        }
    } catch (error) {
        console.error('❌ Błąd podczas pobierania danych z Open Food Facts:', error);
        apiFailureCount++;

        if (apiFailureCount >= MAX_FAILURES_BEFORE_OFFLINE) {
            console.error('❌ Przełączam w tryb offline po błędzie API');
            isApiAvailable = false;
        }

        barcodeCache[barcode] = null;
        return null;
    }
}

/**
 * Pobiera wartości odżywcze dla składnika
 * Próbuje znaleźć produkt w bazie i zwraca jego wartości odżywcze
 */
export async function getNutritionForIngredient(ingredient: string, amount: string): Promise<NutritionData> {
    // Stwórz klucz cache
    const cacheKey = `${ingredient}-${amount}`;

    // Sprawdź cache
    if (ingredientCache[cacheKey]) {
        console.log(`🔍 Używam wartości odżywczych z cache dla "${ingredient}"`);
        return ingredientCache[cacheKey];
    }

    try {
        // Domyślne wartości
        const defaultResult = {
            calories: 0,
            protein: '0g',
            carbs: '0g',
            fats: '0g',
            success: false
        };

        // Wyodrębnij ilość i jednostkę
        const amountMatch = amount.match(/(\d+(?:\.\d+)?)(?:\s*)([a-zA-Z]+)?/);
        if (!amountMatch) {
            return defaultResult;
        }

        const quantityValue = parseFloat(amountMatch[1]);
        const unit = amountMatch[2] || 'g';

        // Przelicznik jednostek na gramy
        const unitToGrams: Record<string, number> = {
            'g': 1,
            'kg': 1000,
            'mg': 0.001,
            'ml': 1,      // Zakładamy gęstość 1g/ml
            'l': 1000,    // Zakładamy gęstość 1g/ml
            'łyżka': 15,  // Przybliżenie
            'łyżeczka': 5 // Przybliżenie
        };

        const quantityInGrams = quantityValue * (unitToGrams[unit] || 1);

        // Wyszukaj produkt
        const products = await searchFood(ingredient);
        if (products.length === 0) {
            return defaultResult;
        }

        // Użyj pierwszego znalezionego produktu
        const product = products[0];

        // Oblicz wartości odżywcze na podstawie ilości
        const nutriments = product.nutriments;
        if (!nutriments) {
            return defaultResult;
        }

        // Pobierz kalorie
        let calories = 0;
        if (nutriments['energy-kcal_100g']) {
            calories = (nutriments['energy-kcal_100g'] * quantityInGrams) / 100;
        } else if (nutriments['energy_100g']) {
            calories = (nutriments['energy_100g'] * quantityInGrams) / 420; // Przybliżone przeliczenie kJ na kcal
        }

        // Pobierz makroskładniki
        const protein = nutriments['proteins_100g'] ?
            `${Math.round((nutriments['proteins_100g'] * quantityInGrams) / 100)}g` : '0g';

        const carbs = nutriments['carbohydrates_100g'] ?
            `${Math.round((nutriments['carbohydrates_100g'] * quantityInGrams) / 100)}g` : '0g';

        const fats = nutriments['fat_100g'] ?
            `${Math.round((nutriments['fat_100g'] * quantityInGrams) / 100)}g` : '0g';

        const result = {
            calories: Math.round(calories),
            protein,
            carbs,
            fats,
            success: true
        };

        // Zapisz w cache
        ingredientCache[cacheKey] = result;

        return result;
    } catch (error) {
        console.error('❌ Błąd podczas pobierania wartości odżywczych:', error);
        return {
            calories: 0,
            protein: '0g',
            carbs: '0g',
            fats: '0g',
            success: false
        };
    }
}

/**
 * Pobiera wartości odżywcze dla listy składników
 */
export async function getNutritionForIngredients(ingredients: Ingredient[]): Promise<NutritionData> {
    try {
        // Użyj Promise.allSettled zamiast Promise.all, aby jeden błąd nie przerwał całego procesu
        const resultsSettled = await Promise.allSettled(
            ingredients.map(ing => getNutritionForIngredient(ing.name, ing.amount))
        );

        // Filtruj tylko udane wyniki
        const results = resultsSettled
            .filter((result): result is PromiseFulfilledResult<NutritionData> => result.status === 'fulfilled')
            .map(result => result.value);

        // Sprawdź, czy mamy jakiekolwiek udane wyniki
        if (results.length === 0) {
            console.log('⚠️ Brak udanych wyników pobierania wartości odżywczych');

            // Estymuj wartości odżywcze na podstawie typów składników
            return estimateNutritionValues(ingredients);
        }

        // Sumuj wartości
        let totalCalories = 0;
        let totalProtein = 0;
        let totalCarbs = 0;
        let totalFats = 0;
        let successCount = 0;

        results.forEach(result => {
            if (result.success) {
                totalCalories += result.calories;
                totalProtein += parseInt(result.protein);
                totalCarbs += parseInt(result.carbs);
                totalFats += parseInt(result.fats);
                successCount++;
            }
        });

        return {
            calories: totalCalories,
            protein: `${totalProtein}g`,
            carbs: `${totalCarbs}g`,
            fats: `${totalFats}g`,
            success: successCount > 0
        };
    } catch (error) {
        console.error('❌ Błąd podczas pobierania wartości odżywczych dla składników:', error);

        // W przypadku błędu, estymuj wartości odżywcze
        return estimateNutritionValues(ingredients);
    }
}

/**
 * Oszacowuje wartości odżywcze na podstawie nazw składników
 */
function estimateNutritionValues(ingredients: Ingredient[]): NutritionData {
    console.log('📊 Estymowanie wartości odżywczych na podstawie listy składników');

    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFats = 0;

    ingredients.forEach(ing => {
        const lowercaseIngredient = ing.name.toLowerCase();

        // Wyciągnij ilość
        const amountMatch = ing.amount.match(/(\d+(?:\.\d+)?)(?:\s*)([a-zA-Z]+)?/);
        if (!amountMatch) return;

        const quantity = parseFloat(amountMatch[1]);
        const unit = amountMatch[2] || 'g';

        // Przelicznik jednostek na gramy
        const unitToGrams: Record<string, number> = {
            'g': 1,
            'kg': 1000,
            'mg': 0.001,
            'ml': 1,      // Zakładamy gęstość 1g/ml
            'l': 1000,    // Zakładamy gęstość 1g/ml
            'łyżka': 15,  // Przybliżenie
            'łyżeczka': 5 // Przybliżenie
        };

        const quantityInGrams = quantity * (unitToGrams[unit] || 1);

        // Podstawowe wartości makroskładników na 100g w zależności od typu produktu
        let proteins = 5;
        let carbs = 15;
        let fats = 5;
        let energy = 150;

        // Dostosuj makroskładniki w zależności od typu produktu
        if (lowercaseIngredient.includes('mięso') || lowercaseIngredient.includes('kurczak') ||
            lowercaseIngredient.includes('indyk') || lowercaseIngredient.includes('wołow') ||
            lowercaseIngredient.includes('wieprz')) {
            proteins = 25;
            carbs = 0;
            fats = 10;
            energy = 200;
        } else if (lowercaseIngredient.includes('ryb') || lowercaseIngredient.includes('łosoś') ||
            lowercaseIngredient.includes('tuńczyk')) {
            proteins = 20;
            carbs = 0;
            fats = 8;
            energy = 180;
        } else if (lowercaseIngredient.includes('ser') || lowercaseIngredient.includes('mleko') ||
            lowercaseIngredient.includes('jogurt') || lowercaseIngredient.includes('twaróg')) {
            proteins = 12;
            carbs = 4;
            fats = 5;
            energy = 110;
        } else if (lowercaseIngredient.includes('jaj')) {
            proteins = 12;
            carbs = 1;
            fats = 10;
            energy = 150;
        } else if (lowercaseIngredient.includes('płatki') || lowercaseIngredient.includes('owsi')) {
            proteins = 12;
            carbs = 60;
            fats = 8;
            energy = 350;
        } else if (lowercaseIngredient.includes('ryż') || lowercaseIngredient.includes('makaron') ||
            lowercaseIngredient.includes('kasza')) {
            proteins = 8;
            carbs = 70;
            fats = 2;
            energy = 350;
        } else if (lowercaseIngredient.includes('chleb') || lowercaseIngredient.includes('bułk')) {
            proteins = 10;
            carbs = 50;
            fats = 3;
            energy = 250;
        } else if (lowercaseIngredient.includes('owoce') || lowercaseIngredient.includes('jabłk') ||
            lowercaseIngredient.includes('banan') || lowercaseIngredient.includes('gruszk')) {
            proteins = 1;
            carbs = 20;
            fats = 0;
            energy = 80;
        } else if (lowercaseIngredient.includes('warzywa') || lowercaseIngredient.includes('pomidor') ||
            lowercaseIngredient.includes('ogórek') || lowercaseIngredient.includes('papryka') ||
            lowercaseIngredient.includes('brokuł') || lowercaseIngredient.includes('dyni')) {
            proteins = 2;
            carbs = 5;
            fats = 0;
            energy = 30;
        } else if (lowercaseIngredient.includes('olej') || lowercaseIngredient.includes('oliwa') ||
            lowercaseIngredient.includes('masło')) {
            proteins = 0;
            carbs = 0;
            fats = 99;
            energy = 900;
        }

        // Oblicz wartości odżywcze dla danej ilości składnika
        const ingredientCalories = (energy * quantityInGrams) / 100;
        const ingredientProtein = (proteins * quantityInGrams) / 100;
        const ingredientCarbs = (carbs * quantityInGrams) / 100;
        const ingredientFats = (fats * quantityInGrams) / 100;

        // Dodaj do sumy
        totalCalories += ingredientCalories;
        totalProtein += ingredientProtein;
        totalCarbs += ingredientCarbs;
        totalFats += ingredientFats;
    });

    return {
        calories: Math.round(totalCalories),
        protein: `${Math.round(totalProtein)}g`,
        carbs: `${Math.round(totalCarbs)}g`,
        fats: `${Math.round(totalFats)}g`,
        success: true
    };
}

/**
 * Wyszukuje i dopasowuje produkty z McDonald's i ich wartości odżywcze
 */
export async function searchMcDonaldsProducts(query: string): Promise<NutritionData | null> {
    // Dla popularnych produktów z McDonald's możemy stworzyć mapowanie
    // Dane na podstawie oficjalnych informacji z McDonald's
    const mcDonaldsProducts: Record<string, NutritionData> = {
        'mcwrap': { calories: 480, protein: '19g', carbs: '48g', fats: '24g', success: true },
        'big mac': { calories: 563, protein: '27g', carbs: '42g', fats: '33g', success: true },
        'cheeseburger': { calories: 313, protein: '15g', carbs: '30g', fats: '14g', success: true },
        'hamburger': { calories: 263, protein: '13g', carbs: '30g', fats: '10g', success: true },
        'mcchicken': { calories: 427, protein: '14g', carbs: '40g', fats: '24g', success: true },
        'mcroyal': { calories: 515, protein: '26g', carbs: '40g', fats: '28g', success: true },
        'filet-o-fish': { calories: 379, protein: '15g', carbs: '38g', fats: '18g', success: true },
        'mcmuffin': { calories: 295, protein: '18g', carbs: '27g', fats: '13g', success: true },
        'jajecznica': { calories: 360, protein: '13g', carbs: '30g', fats: '20g', success: true },
        'hash brown': { calories: 150, protein: '1g', carbs: '15g', fats: '9g', success: true },
        'frytki małe': { calories: 230, protein: '3g', carbs: '30g', fats: '11g', success: true },
        'frytki średnie': { calories: 320, protein: '4g', carbs: '43g', fats: '15g', success: true },
        'frytki duże': { calories: 434, protein: '6g', carbs: '58g', fats: '21g', success: true },
        'nuggets 4 szt': { calories: 170, protein: '10g', carbs: '10g', fats: '10g', success: true },
        'nuggets 6 szt': { calories: 259, protein: '16g', carbs: '16g', fats: '15g', success: true },
        'nuggets 9 szt': { calories: 389, protein: '24g', carbs: '24g', fats: '22g', success: true },
        'coca-cola mała': { calories: 170, protein: '0g', carbs: '42g', fats: '0g', success: true },
        'sprite mały': { calories: 140, protein: '0g', carbs: '35g', fats: '0g', success: true },
        'shake waniliowy': { calories: 340, protein: '11g', carbs: '58g', fats: '7g', success: true },
        'shake czekoladowy': { calories: 370, protein: '11g', carbs: '63g', fats: '8g', success: true },
        'shake truskawkowy': { calories: 360, protein: '10g', carbs: '62g', fats: '7g', success: true },
        'lody': { calories: 200, protein: '5g', carbs: '30g', fats: '6g', success: true },
        'szarlotka': { calories: 270, protein: '2g', carbs: '40g', fats: '11g', success: true }
    };

    const lowercaseQuery = query.toLowerCase();

    // Sprawdź, czy zapytanie zawiera słowo "mcdonalds" lub "mcdonald's"
    if (lowercaseQuery.includes('mcdonalds') || lowercaseQuery.includes("mcdonald's") || lowercaseQuery.includes('mc donalds')) {
        // Sprawdź, czy zapytanie pasuje do któregoś z produktów
        for (const [productName, nutritionData] of Object.entries(mcDonaldsProducts)) {
            if (lowercaseQuery.includes(productName)) {
                console.log(`✅ Znaleziono produkt McDonald's: ${productName}`);
                return nutritionData;
            }
        }

        // Jeśli nie znaleziono konkretnego produktu, ale zapytanie dotyczy McDonald's,
        // zwróć informacje o typowym posiłku śniadaniowym (domyślnie)
        if (lowercaseQuery.includes('śniadani')) {
            console.log(`✅ Dopasowano typowy posiłek śniadaniowy McDonald's`);
            return mcDonaldsProducts['mcmuffin']; // McMuffin jako domyślny produkt śniadaniowy
        }
    }

    return null;
} 