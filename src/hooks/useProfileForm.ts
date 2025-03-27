'use client';

import { useState, useEffect } from 'react';
import { UserProfile } from '@/lib/db';
import { validateProfileForm, ValidationErrors } from '@/lib/profileValidation';
import { useAuth } from '@/lib/authContext';

// Default empty profile template
const emptyProfile: Partial<UserProfile> = {
    bodyMeasurements: {},
    workoutPreferences: {
        exerciseTypes: [],
        availableEquipment: [],
        preferredStyles: []
    },
    scheduleConstraints: {
        preferredDays: [],
        preferredTimes: []
    },
    healthConditions: [],
    injuries: [],
    limitations: [],
    primaryGoals: [],
    dietaryRestrictions: [],
    eatingHabits: {
        macros: {}
    },
    foodPreferences: {
        likes: [],
        dislikes: [],
        intolerances: []
    },
    sleepPatterns: {},
    recoveryPractices: [],
    otherActivities: []
};

export default function useProfileForm() {
    const { userId, isAuthenticated } = useAuth();
    const [formData, setFormData] = useState<Partial<UserProfile>>(emptyProfile);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // Fetch profile data when component mounts and user is authenticated
    useEffect(() => {
        if (isAuthenticated && userId) {
            fetchProfileData();
        }
    }, [isAuthenticated, userId]);

    // Fetch profile data from API
    const fetchProfileData = async () => {
        try {
            setLoading(true);
            const response = await fetch('/api/profile', {
                method: 'GET',
                credentials: 'include',
            });

            if (response.ok) {
                const data = await response.json();
                setFormData({
                    ...emptyProfile,
                    ...data
                });
            } else {
                throw new Error('Failed to fetch profile data');
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
            setErrorMessage('Failed to load profile data. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // Update form data
    const updateFormData = (fieldPath: string, value: any) => {
        setFormData(prevData => {
            // Handle nested fields using path (e.g., 'bodyMeasurements.chest')
            const pathParts = fieldPath.split('.');
            if (pathParts.length === 1) {
                return { ...prevData, [fieldPath]: value };
            }

            // Clone the object to avoid direct mutation
            const newFormData = { ...prevData };
            let current: any = newFormData;

            // Navigate to the nested object
            for (let i = 0; i < pathParts.length - 1; i++) {
                const part = pathParts[i];
                if (!current[part]) {
                    current[part] = {};
                }
                current = current[part];
            }

            // Update the value
            current[pathParts[pathParts.length - 1]] = value;

            return newFormData;
        });

        // Clear success/error messages when user makes changes
        setSuccessMessage(null);
        setErrorMessage(null);
    };

    // Handle form submission
    const submitForm = async (event?: React.FormEvent) => {
        if (event) {
            event.preventDefault();
        }

        // Client-side validation
        const validationErrors = validateProfileForm(formData);
        setErrors(validationErrors);

        if (Object.keys(validationErrors).length > 0) {
            setErrorMessage('Please fix the validation errors before saving.');
            return false;
        }

        try {
            setSaving(true);
            setErrorMessage(null);

            const response = await fetch('/api/profile', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...formData,
                    userId
                }),
                credentials: 'include',
            });

            if (response.ok) {
                const updatedProfile = await response.json();
                setFormData({
                    ...emptyProfile,
                    ...updatedProfile
                });
                setSuccessMessage('Profile saved successfully!');
                return true;
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to save profile');
            }
        } catch (error: any) {
            console.error('Error saving profile:', error);
            setErrorMessage(`Failed to save profile: ${error.message}`);
            return false;
        } finally {
            setSaving(false);
        }
    };

    return {
        formData,
        loading,
        saving,
        errors,
        successMessage,
        errorMessage,
        updateFormData,
        submitForm,
        setErrors,
        setSuccessMessage,
        setErrorMessage
    };
} 