'use client';

import React from 'react';
import useProfileForm from '@/hooks/useProfileForm';
import FormSection from './form/FormSection';
import FormInput from './form/FormInput';
import FormSelect from './form/FormSelect';
import FormCheckbox from './form/FormCheckbox';
import FormMultiSelect from './form/FormMultiSelect';
import FormTextarea from './form/FormTextarea';

// Constants for form options
const GENDER_OPTIONS = [
    { value: '', label: 'Select gender' },
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'non_binary', label: 'Non-binary' },
    { value: 'other', label: 'Other' },
    { value: 'prefer_not_to_say', label: 'Prefer not to say' }
];

const FITNESS_LEVEL_OPTIONS = [
    { value: '', label: 'Select fitness level' },
    { value: 'beginner', label: 'Beginner' },
    { value: 'intermediate', label: 'Intermediate' },
    { value: 'advanced', label: 'Advanced' }
];

const ACTIVITY_LEVEL_OPTIONS = [
    { value: '', label: 'Select activity level' },
    { value: 'sedentary', label: 'Sedentary (little to no exercise)' },
    { value: 'lightly_active', label: 'Lightly active (light exercise 1-3 days/week)' },
    { value: 'moderately_active', label: 'Moderately active (moderate exercise 3-5 days/week)' },
    { value: 'very_active', label: 'Very active (hard exercise 6-7 days/week)' },
    { value: 'extremely_active', label: 'Extremely active (very hard exercise & physical job)' }
];

const PRIMARY_GOAL_OPTIONS = [
    { value: 'weight_loss', label: 'Weight Loss' },
    { value: 'muscle_gain', label: 'Muscle Gain' },
    { value: 'strength', label: 'Strength Improvement' },
    { value: 'endurance', label: 'Endurance Building' },
    { value: 'flexibility', label: 'Flexibility & Mobility' },
    { value: 'general_fitness', label: 'General Fitness' },
    { value: 'stress_reduction', label: 'Stress Reduction' },
    { value: 'sports_performance', label: 'Sports Performance' }
];

const EXERCISE_TYPE_OPTIONS = [
    { value: 'weight_training', label: 'Weight Training' },
    { value: 'cardio', label: 'Cardio/Aerobic' },
    { value: 'hiit', label: 'HIIT (High Intensity Interval Training)' },
    { value: 'crossfit', label: 'Crossfit' },
    { value: 'calisthenics', label: 'Calisthenics/Bodyweight' },
    { value: 'pilates', label: 'Pilates' },
    { value: 'yoga', label: 'Yoga' },
    { value: 'swimming', label: 'Swimming' },
    { value: 'cycling', label: 'Cycling' },
    { value: 'running', label: 'Running' },
    { value: 'sports', label: 'Sports (Team/Individual)' }
];

const EQUIPMENT_OPTIONS = [
    { value: 'none', label: 'None / Bodyweight Only' },
    { value: 'dumbbells', label: 'Dumbbells' },
    { value: 'barbells', label: 'Barbells' },
    { value: 'resistance_bands', label: 'Resistance Bands' },
    { value: 'kettlebells', label: 'Kettlebells' },
    { value: 'machines', label: 'Gym Machines' },
    { value: 'treadmill', label: 'Treadmill' },
    { value: 'stationary_bike', label: 'Stationary Bike' },
    { value: 'elliptical', label: 'Elliptical' },
    { value: 'rower', label: 'Rower' },
    { value: 'pull_up_bar', label: 'Pull-up Bar' },
    { value: 'bench', label: 'Bench' },
    { value: 'medicine_ball', label: 'Medicine Ball' },
    { value: 'stability_ball', label: 'Stability Ball' },
    { value: 'yoga_mat', label: 'Yoga Mat' }
];

const DAYS_OF_WEEK_OPTIONS = [
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
    { value: 'sunday', label: 'Sunday' }
];

const TIME_OF_DAY_OPTIONS = [
    { value: 'early_morning', label: 'Early Morning (5-7 AM)' },
    { value: 'morning', label: 'Morning (7-10 AM)' },
    { value: 'midday', label: 'Midday (10 AM-1 PM)' },
    { value: 'afternoon', label: 'Afternoon (1-4 PM)' },
    { value: 'evening', label: 'Evening (4-7 PM)' },
    { value: 'night', label: 'Night (7-10 PM)' },
    { value: 'late_night', label: 'Late Night (10 PM+)' }
];

const DIETARY_RESTRICTION_OPTIONS = [
    { value: 'none', label: 'None' },
    { value: 'vegetarian', label: 'Vegetarian' },
    { value: 'vegan', label: 'Vegan' },
    { value: 'pescatarian', label: 'Pescatarian' },
    { value: 'keto', label: 'Keto' },
    { value: 'paleo', label: 'Paleo' },
    { value: 'gluten_free', label: 'Gluten-Free' },
    { value: 'dairy_free', label: 'Dairy-Free' },
    { value: 'nut_free', label: 'Nut-Free' },
    { value: 'low_carb', label: 'Low-Carb' },
    { value: 'low_fat', label: 'Low-Fat' },
    { value: 'intermittent_fasting', label: 'Intermittent Fasting' }
];

const SLEEP_QUALITY_OPTIONS = [
    { value: '', label: 'Select sleep quality' },
    { value: 'poor', label: 'Poor' },
    { value: 'fair', label: 'Fair' },
    { value: 'good', label: 'Good' },
    { value: 'excellent', label: 'Excellent' }
];

const STRESS_LEVEL_OPTIONS = [
    { value: '', label: 'Select stress level' },
    { value: 'low', label: 'Low' },
    { value: 'moderate', label: 'Moderate' },
    { value: 'high', label: 'High' }
];

const RECOVERY_PRACTICE_OPTIONS = [
    { value: 'stretching', label: 'Stretching' },
    { value: 'foam_rolling', label: 'Foam Rolling' },
    { value: 'massage', label: 'Massage' },
    { value: 'ice_bath', label: 'Ice Bath/Cold Therapy' },
    { value: 'sauna', label: 'Sauna/Heat Therapy' },
    { value: 'meditation', label: 'Meditation' },
    { value: 'active_recovery', label: 'Active Recovery' },
    { value: 'compression', label: 'Compression Gear' },
    { value: 'supplements', label: 'Recovery Supplements' },
    { value: 'epsom_salts', label: 'Epsom Salt Baths' }
];

export default function ProfileForm() {
    const {
        formData,
        loading,
        saving,
        errors,
        successMessage,
        errorMessage,
        updateFormData,
        submitForm
    } = useProfileForm();

    if (loading) {
        return (
            <div className="flex justify-center py-8">
                <svg className="animate-spin w-8 h-8 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            </div>
        );
    }

    // Helper functions to safely get values
    const getValue = (key: string, defaultValue: any = ''): any => {
        const keyParts = key.split('.');
        let value = formData;
        for (const part of keyParts) {
            if (value === undefined || value === null) return defaultValue;
            value = (value as any)[part];
        }
        return value === undefined || value === null ? defaultValue : value;
    };

    const getNumValue = (key: string, defaultValue: number = 0): number | string => {
        const val = getValue(key, null);
        return val === null ? '' : val;
    };

    return (
        <form onSubmit={(e) => submitForm(e)}>
            {successMessage && (
                <div className="bg-green-900/50 text-green-200 px-4 py-3 rounded-md mb-6">
                    <p>{successMessage}</p>
                </div>
            )}

            {errorMessage && (
                <div className="bg-red-900/50 text-red-200 px-4 py-3 rounded-md mb-6">
                    <p>{errorMessage}</p>
                </div>
            )}

            {/* Personal and Demographic Details */}
            <FormSection
                title="Personal and Demographic Details"
                description="Basic metrics and fitness level information"
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormInput
                        label="Age"
                        id="age"
                        type="number"
                        value={getNumValue('age')}
                        onChange={(value) => updateFormData('age', value === '' ? undefined : parseInt(value))}
                        placeholder="Enter your age"
                        error={errors.age}
                        min={13}
                        max={120}
                    />

                    <FormSelect
                        label="Gender"
                        id="gender"
                        value={getValue('gender', '')}
                        onChange={(value) => updateFormData('gender', value)}
                        options={GENDER_OPTIONS}
                        error={errors.gender}
                    />

                    <FormInput
                        label="Weight (kg)"
                        id="weight"
                        type="number"
                        value={getNumValue('weight')}
                        onChange={(value) => updateFormData('weight', value === '' ? undefined : parseFloat(value))}
                        placeholder="Enter your weight in kg"
                        error={errors.weight}
                        step={0.1}
                    />

                    <FormInput
                        label="Height (cm)"
                        id="height"
                        type="number"
                        value={getNumValue('height')}
                        onChange={(value) => updateFormData('height', value === '' ? undefined : parseFloat(value))}
                        placeholder="Enter your height in cm"
                        error={errors.height}
                        step={0.1}
                    />
                </div>

                <h3 className="text-lg font-medium text-white mt-6 mb-4">Body Measurements (cm)</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FormInput
                        label="Chest"
                        id="chest"
                        type="number"
                        value={getNumValue('bodyMeasurements.chest')}
                        onChange={(value) => updateFormData('bodyMeasurements.chest', value === '' ? undefined : parseFloat(value))}
                        placeholder="Chest measurement"
                        error={errors['bodyMeasurements.chest']}
                        step={0.1}
                    />

                    <FormInput
                        label="Waist"
                        id="waist"
                        type="number"
                        value={getNumValue('bodyMeasurements.waist')}
                        onChange={(value) => updateFormData('bodyMeasurements.waist', value === '' ? undefined : parseFloat(value))}
                        placeholder="Waist measurement"
                        error={errors['bodyMeasurements.waist']}
                        step={0.1}
                    />

                    <FormInput
                        label="Hips"
                        id="hips"
                        type="number"
                        value={getNumValue('bodyMeasurements.hips')}
                        onChange={(value) => updateFormData('bodyMeasurements.hips', value === '' ? undefined : parseFloat(value))}
                        placeholder="Hips measurement"
                        error={errors['bodyMeasurements.hips']}
                        step={0.1}
                    />

                    <FormInput
                        label="Arms"
                        id="arms"
                        type="number"
                        value={getNumValue('bodyMeasurements.arms')}
                        onChange={(value) => updateFormData('bodyMeasurements.arms', value === '' ? undefined : parseFloat(value))}
                        placeholder="Arms measurement"
                        error={errors['bodyMeasurements.arms']}
                        step={0.1}
                    />

                    <FormInput
                        label="Thighs"
                        id="thighs"
                        type="number"
                        value={getNumValue('bodyMeasurements.thighs')}
                        onChange={(value) => updateFormData('bodyMeasurements.thighs', value === '' ? undefined : parseFloat(value))}
                        placeholder="Thighs measurement"
                        error={errors['bodyMeasurements.thighs']}
                        step={0.1}
                    />
                </div>

                <h3 className="text-lg font-medium text-white mt-6 mb-4">Current Fitness Level</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormSelect
                        label="Fitness Level"
                        id="fitnessLevel"
                        value={getValue('fitnessLevel', '')}
                        onChange={(value) => updateFormData('fitnessLevel', value)}
                        options={FITNESS_LEVEL_OPTIONS}
                        error={errors.fitnessLevel}
                    />

                    <FormSelect
                        label="Activity Level"
                        id="activityLevel"
                        value={getValue('activityLevel', '')}
                        onChange={(value) => updateFormData('activityLevel', value)}
                        options={ACTIVITY_LEVEL_OPTIONS}
                        error={errors.activityLevel}
                    />
                </div>

                <div className="mt-4">
                    <FormTextarea
                        label="Recent Changes in Training Routine"
                        id="recentChanges"
                        value={getValue('recentChanges', '')}
                        onChange={(value) => updateFormData('recentChanges', value)}
                        placeholder="Describe any recent changes in your training routine or physical activity."
                        error={errors.recentChanges}
                    />
                </div>
            </FormSection>

            {/* Health and Medical Background */}
            <FormSection
                title="Health and Medical Background"
                description="Information about health conditions, injuries, and limitations"
            >
                <div className="space-y-6">
                    <FormMultiSelect
                        label="Health Conditions"
                        id="healthConditions"
                        value={getValue('healthConditions', [])}
                        onChange={(value) => updateFormData('healthConditions', value)}
                        options={[]}
                        placeholder="Enter any health conditions (e.g., diabetes, high blood pressure)"
                        allowCustomValues={true}
                        error={errors.healthConditions}
                    />

                    <FormMultiSelect
                        label="Injuries"
                        id="injuries"
                        value={getValue('injuries', [])}
                        onChange={(value) => updateFormData('injuries', value)}
                        options={[]}
                        placeholder="Enter any past or current injuries"
                        allowCustomValues={true}
                        error={errors.injuries}
                    />

                    <FormMultiSelect
                        label="Physical Limitations"
                        id="limitations"
                        value={getValue('limitations', [])}
                        onChange={(value) => updateFormData('limitations', value)}
                        options={[]}
                        placeholder="Enter any physical limitations or mobility issues"
                        allowCustomValues={true}
                        error={errors.limitations}
                    />

                    <FormCheckbox
                        label="I have medical clearance to perform physical exercises"
                        id="medicalClearance"
                        checked={getValue('medicalClearance', false)}
                        onChange={(value) => updateFormData('medicalClearance', value)}
                        hint="Check this if you have been cleared by a healthcare professional to exercise"
                        error={errors.medicalClearance}
                    />
                </div>
            </FormSection>

            {/* Fitness Goals and Preferences */}
            <FormSection
                title="Fitness Goals and Preferences"
                description="Your fitness goals, preferred exercise types, and schedule constraints"
            >
                <div className="space-y-6">
                    <FormMultiSelect
                        label="Primary Goals"
                        id="primaryGoals"
                        value={getValue('primaryGoals', [])}
                        onChange={(value) => updateFormData('primaryGoals', value)}
                        options={PRIMARY_GOAL_OPTIONS}
                        placeholder="Select your primary fitness goals"
                        error={errors.primaryGoals}
                    />

                    <h3 className="text-lg font-medium text-white mb-4">Workout Preferences</h3>
                    <div className="space-y-6">
                        <FormMultiSelect
                            label="Exercise Types"
                            id="exerciseTypes"
                            value={getValue('workoutPreferences.exerciseTypes', [])}
                            onChange={(value) => updateFormData('workoutPreferences.exerciseTypes', value)}
                            options={EXERCISE_TYPE_OPTIONS}
                            placeholder="Select preferred exercise types"
                            error={errors['workoutPreferences.exerciseTypes']}
                        />

                        <FormMultiSelect
                            label="Available Equipment"
                            id="availableEquipment"
                            value={getValue('workoutPreferences.availableEquipment', [])}
                            onChange={(value) => updateFormData('workoutPreferences.availableEquipment', value)}
                            options={EQUIPMENT_OPTIONS}
                            placeholder="Select equipment you have access to"
                            error={errors['workoutPreferences.availableEquipment']}
                        />

                        <FormMultiSelect
                            label="Preferred Workout Styles"
                            id="preferredStyles"
                            value={getValue('workoutPreferences.preferredStyles', [])}
                            onChange={(value) => updateFormData('workoutPreferences.preferredStyles', value)}
                            options={[]}
                            placeholder="Enter your preferred workout styles (e.g., circuit training, split routines)"
                            allowCustomValues={true}
                            error={errors['workoutPreferences.preferredStyles']}
                        />
                    </div>

                    <h3 className="text-lg font-medium text-white mb-4">Schedule Constraints</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormInput
                            label="Workouts per Week"
                            id="frequencyPerWeek"
                            type="number"
                            value={getNumValue('scheduleConstraints.frequencyPerWeek')}
                            onChange={(value) => updateFormData('scheduleConstraints.frequencyPerWeek', value === '' ? undefined : parseInt(value))}
                            placeholder="How many days per week can you workout?"
                            error={errors['scheduleConstraints.frequencyPerWeek']}
                            min={0}
                            max={7}
                        />

                        <FormInput
                            label="Session Duration (minutes)"
                            id="sessionDuration"
                            type="number"
                            value={getNumValue('scheduleConstraints.sessionDuration')}
                            onChange={(value) => updateFormData('scheduleConstraints.sessionDuration', value === '' ? undefined : parseInt(value))}
                            placeholder="Average duration per workout session"
                            error={errors['scheduleConstraints.sessionDuration']}
                            min={5}
                            step={5}
                        />

                        <FormMultiSelect
                            label="Preferred Days"
                            id="preferredDays"
                            value={getValue('scheduleConstraints.preferredDays', [])}
                            onChange={(value) => updateFormData('scheduleConstraints.preferredDays', value)}
                            options={DAYS_OF_WEEK_OPTIONS}
                            placeholder="Select your preferred workout days"
                            error={errors['scheduleConstraints.preferredDays']}
                        />

                        <FormMultiSelect
                            label="Preferred Times"
                            id="preferredTimes"
                            value={getValue('scheduleConstraints.preferredTimes', [])}
                            onChange={(value) => updateFormData('scheduleConstraints.preferredTimes', value)}
                            options={TIME_OF_DAY_OPTIONS}
                            placeholder="Select your preferred workout times"
                            error={errors['scheduleConstraints.preferredTimes']}
                        />
                    </div>
                </div>
            </FormSection>

            {/* Dietary Information and Nutritional Goals */}
            <FormSection
                title="Dietary Information and Nutritional Goals"
                description="Your dietary restrictions, eating habits, and food preferences"
            >
                <div className="space-y-6">
                    <FormMultiSelect
                        label="Dietary Restrictions"
                        id="dietaryRestrictions"
                        value={getValue('dietaryRestrictions', [])}
                        onChange={(value) => updateFormData('dietaryRestrictions', value)}
                        options={DIETARY_RESTRICTION_OPTIONS}
                        placeholder="Select any dietary restrictions or diets you follow"
                        error={errors.dietaryRestrictions}
                    />

                    <h3 className="text-lg font-medium text-white mb-4">Eating Habits</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormInput
                            label="Meals per Day"
                            id="mealsPerDay"
                            type="number"
                            value={getNumValue('eatingHabits.mealsPerDay')}
                            onChange={(value) => updateFormData('eatingHabits.mealsPerDay', value === '' ? undefined : parseInt(value))}
                            placeholder="How many meals do you eat per day?"
                            error={errors['eatingHabits.mealsPerDay']}
                            min={1}
                            max={10}
                        />

                        <FormInput
                            label="Target Calories (per day)"
                            id="targetCalories"
                            type="number"
                            value={getNumValue('eatingHabits.targetCalories')}
                            onChange={(value) => updateFormData('eatingHabits.targetCalories', value === '' ? undefined : parseInt(value))}
                            placeholder="Enter your target daily calorie intake"
                            error={errors['eatingHabits.targetCalories']}
                            min={500}
                            step={50}
                        />
                    </div>

                    <h4 className="text-md font-medium text-white mb-2">Macronutrient Goals (Percentages)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <FormInput
                            label="Protein (%)"
                            id="proteinPercentage"
                            type="number"
                            value={getNumValue('eatingHabits.macros.protein')}
                            onChange={(value) => updateFormData('eatingHabits.macros.protein', value === '' ? undefined : parseInt(value))}
                            placeholder="Protein percentage"
                            error={errors['eatingHabits.macros.protein']}
                            min={0}
                            max={100}
                        />

                        <FormInput
                            label="Carbs (%)"
                            id="carbsPercentage"
                            type="number"
                            value={getNumValue('eatingHabits.macros.carbs')}
                            onChange={(value) => updateFormData('eatingHabits.macros.carbs', value === '' ? undefined : parseInt(value))}
                            placeholder="Carbs percentage"
                            error={errors['eatingHabits.macros.carbs']}
                            min={0}
                            max={100}
                        />

                        <FormInput
                            label="Fats (%)"
                            id="fatsPercentage"
                            type="number"
                            value={getNumValue('eatingHabits.macros.fats')}
                            onChange={(value) => updateFormData('eatingHabits.macros.fats', value === '' ? undefined : parseInt(value))}
                            placeholder="Fats percentage"
                            error={errors['eatingHabits.macros.fats']}
                            min={0}
                            max={100}
                        />
                    </div>

                    <p className="text-xs text-gray-400 mt-1">Note: Protein, carbs, and fats percentages should add up to 100%</p>
                    {errors['eatingHabits.macros'] && (
                        <p className="text-sm text-red-400 mt-2">{errors['eatingHabits.macros']}</p>
                    )}

                    <h3 className="text-lg font-medium text-white mb-4 mt-6">Food Preferences</h3>
                    <div className="space-y-6">
                        <FormMultiSelect
                            label="Foods You Like"
                            id="foodLikes"
                            value={getValue('foodPreferences.likes', [])}
                            onChange={(value) => updateFormData('foodPreferences.likes', value)}
                            options={[]}
                            placeholder="Enter foods you particularly enjoy"
                            allowCustomValues={true}
                            error={errors['foodPreferences.likes']}
                        />

                        <FormMultiSelect
                            label="Foods You Dislike"
                            id="foodDislikes"
                            value={getValue('foodPreferences.dislikes', [])}
                            onChange={(value) => updateFormData('foodPreferences.dislikes', value)}
                            options={[]}
                            placeholder="Enter foods you dislike or avoid"
                            allowCustomValues={true}
                            error={errors['foodPreferences.dislikes']}
                        />

                        <FormMultiSelect
                            label="Food Intolerances"
                            id="foodIntolerances"
                            value={getValue('foodPreferences.intolerances', [])}
                            onChange={(value) => updateFormData('foodPreferences.intolerances', value)}
                            options={[]}
                            placeholder="Enter any food intolerances (e.g., lactose, gluten)"
                            allowCustomValues={true}
                            error={errors['foodPreferences.intolerances']}
                        />
                    </div>
                </div>
            </FormSection>

            {/* Lifestyle Factors */}
            <FormSection
                title="Lifestyle Factors"
                description="Information about your daily routine, sleep patterns, and more"
            >
                <div className="space-y-6">
                    <FormTextarea
                        label="Daily Routine"
                        id="dailyRoutine"
                        value={getValue('dailyRoutine', '')}
                        onChange={(value) => updateFormData('dailyRoutine', value)}
                        placeholder="Briefly describe your typical daily routine (e.g., work hours, commute, family responsibilities)"
                        error={errors.dailyRoutine}
                        rows={4}
                    />

                    <h3 className="text-lg font-medium text-white mb-4">Sleep Patterns</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormInput
                            label="Average Sleep (hours per night)"
                            id="averageSleep"
                            type="number"
                            value={getNumValue('sleepPatterns.averageHours')}
                            onChange={(value) => updateFormData('sleepPatterns.averageHours', value === '' ? undefined : parseFloat(value))}
                            placeholder="How many hours do you sleep on average?"
                            error={errors['sleepPatterns.averageHours']}
                            min={1}
                            max={16}
                            step={0.5}
                        />

                        <FormSelect
                            label="Sleep Quality"
                            id="sleepQuality"
                            value={getValue('sleepPatterns.quality', '')}
                            onChange={(value) => updateFormData('sleepPatterns.quality', value)}
                            options={SLEEP_QUALITY_OPTIONS}
                            error={errors['sleepPatterns.quality']}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                        <FormSelect
                            label="Stress Level"
                            id="stressLevel"
                            value={getValue('stressLevel', '')}
                            onChange={(value) => updateFormData('stressLevel', value)}
                            options={STRESS_LEVEL_OPTIONS}
                            error={errors.stressLevel}
                        />

                        <FormInput
                            label="Daily Water Intake (cups)"
                            id="hydration"
                            type="number"
                            value={getNumValue('hydration')}
                            onChange={(value) => updateFormData('hydration', value === '' ? undefined : parseFloat(value))}
                            placeholder="How many cups of water do you drink daily?"
                            error={errors.hydration}
                            min={0}
                            step={0.5}
                        />
                    </div>

                    <FormMultiSelect
                        label="Recovery Practices"
                        id="recoveryPractices"
                        value={getValue('recoveryPractices', [])}
                        onChange={(value) => updateFormData('recoveryPractices', value)}
                        options={RECOVERY_PRACTICE_OPTIONS}
                        placeholder="Select recovery practices you use"
                        error={errors.recoveryPractices}
                    />

                    <FormMultiSelect
                        label="Other Physical Activities"
                        id="otherActivities"
                        value={getValue('otherActivities', [])}
                        onChange={(value) => updateFormData('otherActivities', value)}
                        options={[]}
                        placeholder="Enter other physical activities or sports you participate in"
                        allowCustomValues={true}
                        error={errors.otherActivities}
                    />
                </div>
            </FormSection>

            {/* Submit button */}
            <div className="mt-8 flex justify-center">
                <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-md shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {saving ? (
                        <div className="flex items-center">
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Saving Profile...
                        </div>
                    ) : 'Save Profile'}
                </button>
            </div>
        </form>
    );
} 