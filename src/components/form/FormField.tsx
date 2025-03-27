'use client';

import React from 'react';

interface FormFieldProps {
    label: string;
    id: string;
    error?: string;
    required?: boolean;
    hint?: string;
    children: React.ReactNode;
}

export default function FormField({ label, id, error, required = false, hint, children }: FormFieldProps) {
    return (
        <div className="mb-4">
            <label
                htmlFor={id}
                className="block text-sm font-medium text-gray-300 mb-1"
            >
                {label}
                {required && <span className="text-red-500 ml-1">*</span>}
            </label>
            {children}
            {hint && <p className="mt-1 text-sm text-gray-400">{hint}</p>}
            {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
        </div>
    );
} 