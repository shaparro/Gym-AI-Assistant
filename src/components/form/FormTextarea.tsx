'use client';

import React from 'react';
import FormField from './FormField';

interface FormTextareaProps {
    label: string;
    id: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    required?: boolean;
    error?: string;
    hint?: string;
    rows?: number;
    disabled?: boolean;
}

export default function FormTextarea({
    label,
    id,
    value,
    onChange,
    placeholder,
    required = false,
    error,
    hint,
    rows = 3,
    disabled = false
}: FormTextareaProps) {
    return (
        <FormField label={label} id={id} error={error} required={required} hint={hint}>
            <textarea
                id={id}
                name={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                rows={rows}
                disabled={disabled}
                className={`
                    w-full px-3 py-2 bg-gray-700 border rounded-md focus:outline-none focus:ring-1 
                    ${error
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-gray-600 focus:ring-indigo-500 focus:border-indigo-500'
                    }
                    text-white placeholder-gray-400
                    disabled:opacity-50 disabled:cursor-not-allowed
                    resize-y
                `}
            />
        </FormField>
    );
} 