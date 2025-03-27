'use client';

import React from 'react';
import FormField from './FormField';

interface Option {
    value: string;
    label: string;
}

interface FormSelectProps {
    label: string;
    id: string;
    value: string;
    onChange: (value: string) => void;
    options: Option[];
    required?: boolean;
    error?: string;
    hint?: string;
    placeholder?: string;
    disabled?: boolean;
}

export default function FormSelect({
    label,
    id,
    value,
    onChange,
    options,
    required = false,
    error,
    hint,
    placeholder,
    disabled = false
}: FormSelectProps) {
    return (
        <FormField label={label} id={id} error={error} required={required} hint={hint}>
            <select
                id={id}
                name={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                disabled={disabled}
                className={`
                    w-full px-3 py-2 bg-gray-700 border rounded-md focus:outline-none focus:ring-1 
                    ${error
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-gray-600 focus:ring-indigo-500 focus:border-indigo-500'
                    }
                    text-white placeholder-gray-400
                    disabled:opacity-50 disabled:cursor-not-allowed
                `}
            >
                {placeholder && (
                    <option value="" disabled>
                        {placeholder}
                    </option>
                )}
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </FormField>
    );
} 