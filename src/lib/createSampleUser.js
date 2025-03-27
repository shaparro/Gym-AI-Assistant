// Script to create a sample user with full profile data
const { getDb } = require('./db');
const { createUser } = require('./auth');
const bcrypt = require('bcryptjs');

// Create the user and profile
function setupSampleUser() {
    const username = 'gymbros';
    const password = 'gymbros';

    try {
        console.log("Setting up sample user...");

        // Get database instance
        const db = getDb();

        // Check if user already exists
        const existingUser = db.getUserByUsername(username);
        let userId;

        if (existingUser) {
            console.log("User already exists, using existing user ID");
            userId = existingUser.id;
        } else {
            // Create user
            console.log("Creating new user...");
            const hashedPassword = bcrypt.hashSync(password, 10);
            const newUser = db.createUser(username, hashedPassword);
            userId = newUser.id;
            console.log(`Created user with ID: ${userId}`);
        }

        // Create sample profile with complete data
        const sampleProfile = {
            userId: userId,
            // Personal and Demographic Details
            age: 28,
            gender: 'male',
            weight: 82,
            height: 183,
            bodyMeasurements: {
                chest: 102,
                waist: 85,
                hips: 98,
                arms: 38,
                thighs: 60
            },
            fitnessLevel: 'intermediate',
            activityLevel: 'moderately_active',
            recentChanges: 'Zwiększyłem ilość treningów cardio w ostatnim miesiącu.',

            // Health and Medical Background
            healthConditions: [],
            injuries: ['Drobny uraz kolana sprzed 2 lat'],
            limitations: [],
            medicalClearance: true,

            // Fitness Goals and Preferences
            primaryGoals: ['muscle_gain', 'strength', 'general_fitness'],
            workoutPreferences: {
                exerciseTypes: ['weight_training', 'functional_training', 'cardio'],
                availableEquipment: ['full_gym', 'dumbbells', 'barbell'],
                preferredStyles: ['split_routines', 'strength_training']
            },
            scheduleConstraints: {
                frequencyPerWeek: 5,
                sessionDuration: 75,
                preferredDays: ['Monday', 'Tuesday', 'Thursday', 'Friday', 'Saturday'],
                preferredTimes: ['Evening']
            },

            // Dietary Information
            dietaryRestrictions: [],
            eatingHabits: {
                mealsPerDay: 5,
                targetCalories: 2800,
                macros: {
                    protein: 30,
                    carbs: 50,
                    fats: 20
                }
            },
            foodPreferences: {
                likes: ['chicken', 'rice', 'eggs', 'oats', 'vegetables', 'fruit'],
                dislikes: ['seafood', 'processed foods'],
                intolerances: []
            },

            // Lifestyle Factors
            dailyRoutine: 'Praca biurowa 9-17, trening po pracy.',
            sleepPatterns: {
                averageHours: 7,
                quality: 'good'
            },
            stressLevel: 'moderate',
            hydration: 10,
            recoveryPractices: ['stretching', 'foam_rolling'],
            otherActivities: ['Occasional hiking on weekends', 'Recreational basketball']
        };

        // Save profile
        console.log("Creating profile...");
        const updatedProfile = db.createOrUpdateUserProfile(sampleProfile);
        console.log("Sample user and profile created successfully!");
        console.log("Username:", username);
        console.log("Password:", password);

        return { success: true, userId, profile: updatedProfile };
    } catch (error) {
        console.error("Error creating sample user:", error);
        return { success: false, error: error.message };
    }
}

// Run the setup
setupSampleUser(); 