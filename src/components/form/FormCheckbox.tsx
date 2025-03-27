'use client';

import React from 'react';

interface FormCheckboxProps {
    label: string;
    id: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    error?: string;
    hint?: string;
    disabled?: boolean;
}

export default function FormCheckbox({
    label,
    id,
    checked,
    onChange,
    error,
    hint,
    disabled = false
}: FormCheckboxProps) {
    return (
        <div className="mb-4">
            <div className="flex items-center">
                <input
                    id={id}
                    name={id}
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onChange(e.target.checked)}
                    disabled={disabled}
                    className={`
                        w-4 h-4 text-indigo-600 border-gray-500 rounded 
                        focus:ring-indigo-500 focus:outline-none
                        bg-gray-700 checked:bg-indigo-600
                        disabled:opacity-50 disabled:cursor-not-allowed
                    `}
                />
                <label
                    htmlFor={id}
                    className="ml-2 block text-sm text-gray-300 cursor-pointer"
                >
                    {label}
                </label>
            </div>
            {hint && <p className="mt-1 text-sm text-gray-400 ml-6">{hint}</p>}
            {error && <p className="mt-1 text-sm text-red-400 ml-6">{error}</p>}
        </div>
    );
} 