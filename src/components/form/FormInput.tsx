'use client';

import React from 'react';
import FormField from './FormField';

interface FormInputProps {
    label: string;
    id: string;
    type?: string;
    value: string | number;
    onChange: (value: string) => void;
    placeholder?: string;
    required?: boolean;
    error?: string;
    hint?: string;
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
}

export default function FormInput({
    label,
    id,
    type = 'text',
    value,
    onChange,
    placeholder,
    required = false,
    error,
    hint,
    min,
    max,
    step,
    disabled = false
}: FormInputProps) {
    return (
        <FormField label={label} id={id} error={error} required={required} hint={hint}>
            <input
                id={id}
                name={id}
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                disabled={disabled}
                min={min}
                max={max}
                step={step}
                className={`
                    w-full px-3 py-2 bg-gray-700 border rounded-md focus:outline-none focus:ring-1 
                    ${error
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-gray-600 focus:ring-indigo-500 focus:border-indigo-500'
                    }
                    text-white placeholder-gray-400
                    disabled:opacity-50 disabled:cursor-not-allowed
                `}
            />
        </FormField>
    );
} 