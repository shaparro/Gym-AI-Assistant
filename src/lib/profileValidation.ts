import { UserProfile } from './db';

// Define validation errors interface to track errors for each field
export interface ValidationErrors {
    [key: string]: string;
}

// Validate a user profile form submission
export function validateProfileForm(data: Partial<UserProfile>): ValidationErrors {
    const errors: ValidationErrors = {};

    // Personal and Demographic Details validation
    if (data.age !== undefined) {
        if (isNaN(data.age) || data.age < 13 || data.age > 120) {
            errors.age = 'Age must be between 13 and 120';
        }
    }

    if (data.weight !== undefined) {
        if (isNaN(data.weight) || data.weight <= 0) {
            errors.weight = 'Weight must be a positive number';
        }
    }

    if (data.height !== undefined) {
        if (isNaN(data.height) || data.height <= 0) {
            errors.height = 'Height must be a positive number';
        }
    }

    // Body measurements validation
    if (data.bodyMeasurements) {
        const { chest, waist, hips, arms, thighs } = data.bodyMeasurements;

        if (chest !== undefined && (isNaN(chest) || chest <= 0)) {
            errors['bodyMeasurements.chest'] = 'Chest measurement must be a positive number';
        }

        if (waist !== undefined && (isNaN(waist) || waist <= 0)) {
            errors['bodyMeasurements.waist'] = 'Waist measurement must be a positive number';
        }

        if (hips !== undefined && (isNaN(hips) || hips <= 0)) {
            errors['bodyMeasurements.hips'] = 'Hips measurement must be a positive number';
        }

        if (arms !== undefined && (isNaN(arms) || arms <= 0)) {
            errors['bodyMeasurements.arms'] = 'Arms measurement must be a positive number';
        }

        if (thighs !== undefined && (isNaN(thighs) || thighs <= 0)) {
            errors['bodyMeasurements.thighs'] = 'Thighs measurement must be a positive number';
        }
    }

    // Schedule constraints validation
    if (data.scheduleConstraints) {
        const { frequencyPerWeek, sessionDuration } = data.scheduleConstraints;

        if (frequencyPerWeek !== undefined) {
            if (isNaN(frequencyPerWeek) || frequencyPerWeek < 0 || frequencyPerWeek > 7) {
                errors['scheduleConstraints.frequencyPerWeek'] = 'Frequency must be between 0 and 7 days per week';
            }
        }

        if (sessionDuration !== undefined) {
            if (isNaN(sessionDuration) || sessionDuration <= 0) {
                errors['scheduleConstraints.sessionDuration'] = 'Session duration must be a positive number';
            }
        }
    }

    // Eating habits validation
    if (data.eatingHabits) {
        const { mealsPerDay, targetCalories, macros } = data.eatingHabits;

        if (mealsPerDay !== undefined) {
            if (isNaN(mealsPerDay) || mealsPerDay < 1 || mealsPerDay > 10) {
                errors['eatingHabits.mealsPerDay'] = 'Meals per day must be between 1 and 10';
            }
        }

        if (targetCalories !== undefined) {
            if (isNaN(targetCalories) || targetCalories < 500) {
                errors['eatingHabits.targetCalories'] = 'Target calories must be at least 500';
            }
        }

        if (macros) {
            const { protein, carbs, fats } = macros;

            if (protein !== undefined && (isNaN(protein) || protein < 0 || protein > 100)) {
                errors['eatingHabits.macros.protein'] = 'Protein percentage must be between 0 and 100';
            }

            if (carbs !== undefined && (isNaN(carbs) || carbs < 0 || carbs > 100)) {
                errors['eatingHabits.macros.carbs'] = 'Carbs percentage must be between 0 and 100';
            }

            if (fats !== undefined && (isNaN(fats) || fats < 0 || fats > 100)) {
                errors['eatingHabits.macros.fats'] = 'Fats percentage must be between 0 and 100';
            }

            // Ensure macros add up to 100%
            if (protein !== undefined && carbs !== undefined && fats !== undefined) {
                const total = protein + carbs + fats;
                if (Math.abs(total - 100) > 1) { // Allow small rounding errors
                    errors['eatingHabits.macros'] = 'Macros percentages should add up to 100%';
                }
            }
        }
    }

    // Sleep patterns validation
    if (data.sleepPatterns) {
        const { averageHours } = data.sleepPatterns;

        if (averageHours !== undefined) {
            if (isNaN(averageHours) || averageHours < 1 || averageHours > 16) {
                errors['sleepPatterns.averageHours'] = 'Average sleep hours must be between 1 and 16';
            }
        }
    }

    // Hydration validation
    if (data.hydration !== undefined) {
        if (isNaN(data.hydration) || data.hydration < 0) {
            errors.hydration = 'Hydration must be a non-negative number';
        }
    }

    return errors;
} 