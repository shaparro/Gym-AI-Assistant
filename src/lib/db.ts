// Simple in-memory database for development
// This avoids using Node.js specific modules that are incompatible with Edge Runtime

// User type definition
interface User {
    id: number;
    username: string;
    password: string;
    createdAt: string;
    hasCompletedProfile: boolean;
}

// User profile type definition
export interface UserProfile {
    userId: number;
    // Personal and Demographic Details
    age?: number;
    gender?: string;
    weight?: number;
    height?: number;
    bodyMeasurements?: {
        chest?: number;
        waist?: number;
        hips?: number;
        arms?: number;
        thighs?: number;
    };
    fitnessLevel?: 'beginner' | 'intermediate' | 'advanced';
    activityLevel?: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extremely_active';
    recentChanges?: string;

    // Health and Medical Background
    healthConditions?: string[];
    injuries?: string[];
    limitations?: string[];
    medicalClearance?: boolean;

    // Fitness Goals and Preferences
    primaryGoals?: string[];
    workoutPreferences?: {
        exerciseTypes?: string[];
        availableEquipment?: string[];
        preferredStyles?: string[];
    };
    scheduleConstraints?: {
        frequencyPerWeek?: number;
        sessionDuration?: number;
        preferredDays?: string[];
        preferredTimes?: string[];
    };

    // Dietary Information
    dietaryRestrictions?: string[];
    eatingHabits?: {
        mealsPerDay?: number;
        targetCalories?: number;
        macros?: {
            protein?: number;
            carbs?: number;
            fats?: number;
        };
    };
    foodPreferences?: {
        likes?: string[];
        dislikes?: string[];
        intolerances?: string[];
    };

    // Meal Plan
    mealPlan?: {
        plan: {
            day: string;
            meals: {
                mealNumber: number;
                mealName: string;
                description: string;
                ingredients: {
                    name: string;
                    amount: string;
                }[];
                calories: number;
                macros: {
                    protein: string;
                    carbs: string;
                    fats: string;
                };
            }[];
        }[];
        lastUpdated: string;
    };

    // Lifestyle Factors
    dailyRoutine?: string;
    sleepPatterns?: {
        averageHours?: number;
        quality?: 'poor' | 'fair' | 'good' | 'excellent';
    };
    stressLevel?: 'low' | 'moderate' | 'high';
    hydration?: number; // cups of water per day
    recoveryPractices?: string[];
    otherActivities?: string[];

    // Metadata
    lastUpdated?: string;
}

// In-memory database store
class InMemoryDB {
    private users: User[] = [];
    private userProfiles: UserProfile[] = [];
    private userId = 1;

    // User operations
    getUserByUsername(username: string): User | undefined {
        return this.users.find(user => user.username === username);
    }

    getUserById(id: number): User | undefined {
        return this.users.find(user => user.id === id);
    }

    createUser(username: string, password: string): { id: number } {
        // Check if user already exists
        if (this.getUserByUsername(username)) {
            throw new Error('User already exists');
        }

        // Create new user
        const newUser: User = {
            id: this.userId++,
            username,
            password,
            createdAt: new Date().toISOString(),
            hasCompletedProfile: false
        };

        // Add to users array
        this.users.push(newUser);

        return { id: newUser.id };
    }

    // Profile operations
    getUserProfile(userId: number): UserProfile | undefined {
        return this.userProfiles.find(profile => profile.userId === userId);
    }

    createOrUpdateUserProfile(profile: UserProfile): UserProfile {
        const existingProfileIndex = this.userProfiles.findIndex(p => p.userId === profile.userId);

        if (existingProfileIndex >= 0) {
            // Update existing profile
            const updatedProfile = {
                ...this.userProfiles[existingProfileIndex],
                ...profile,
                lastUpdated: new Date().toISOString()
            };
            this.userProfiles[existingProfileIndex] = updatedProfile;

            // Update user hasCompletedProfile flag
            const user = this.getUserById(profile.userId);
            if (user) {
                user.hasCompletedProfile = true;
            }

            return updatedProfile;
        } else {
            // Create new profile
            const newProfile: UserProfile = {
                ...profile,
                lastUpdated: new Date().toISOString()
            };
            this.userProfiles.push(newProfile);

            // Update user hasCompletedProfile flag
            const user = this.getUserById(profile.userId);
            if (user) {
                user.hasCompletedProfile = true;
            }

            return newProfile;
        }
    }

    // Additional methods can be added as needed
}

// Singleton instance
let db: InMemoryDB;

export function getDb() {
    if (!db) {
        db = new InMemoryDB();

        // Add a test user for development
        try {
            db.createUser('test', '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.q1lRps.9cGLcZEiGDMVr5yUP1KUOYTa'); // password: 'test'
        } catch (error) {
            // Ignore if user already exists
        }
    }

    return db;
} 