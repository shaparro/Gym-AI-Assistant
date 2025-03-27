'use client';

import React, { useState } from 'react';
import FormField from './FormField';

interface Option {
    value: string;
    label: string;
}

interface FormMultiSelectProps {
    label: string;
    id: string;
    value: string[];
    onChange: (value: string[]) => void;
    options: Option[];
    required?: boolean;
    error?: string;
    hint?: string;
    placeholder?: string;
    disabled?: boolean;
    allowCustomValues?: boolean;
}

export default function FormMultiSelect({
    label,
    id,
    value,
    onChange,
    options,
    required = false,
    error,
    hint,
    placeholder = 'Select options...',
    disabled = false,
    allowCustomValues = false
}: FormMultiSelectProps) {
    const [inputValue, setInputValue] = useState('');
    const [isOpen, setIsOpen] = useState(false);

    const addItem = (itemValue: string) => {
        if (!value.includes(itemValue)) {
            onChange([...value, itemValue]);
        }
        setInputValue('');
    };

    const removeItem = (itemValue: string) => {
        onChange(value.filter(v => v !== itemValue));
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && inputValue.trim() && allowCustomValues) {
            e.preventDefault();
            addItem(inputValue.trim());
        } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
            removeItem(value[value.length - 1]);
        }
    };

    const filteredOptions = options.filter(option =>
        !value.includes(option.value) &&
        option.label.toLowerCase().includes(inputValue.toLowerCase())
    );

    return (
        <FormField label={label} id={id} error={error} required={required} hint={hint}>
            <div className="relative">
                <div
                    className={`
                        min-h-10 flex flex-wrap items-center gap-1 p-1 border rounded-md 
                        bg-gray-700 focus-within:ring-1 focus-within:ring-indigo-500
                        ${error ? 'border-red-500' : 'border-gray-600 focus-within:border-indigo-500'}
                        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-text'}
                    `}
                    onClick={() => !disabled && document.getElementById(`${id}-input`)?.focus()}
                >
                    {value.map(itemValue => {
                        const option = options.find(o => o.value === itemValue);
                        const display = option ? option.label : itemValue;

                        return (
                            <div
                                key={itemValue}
                                className="flex items-center bg-gray-600 text-gray-200 text-sm rounded px-2 py-1"
                            >
                                <span>{display}</span>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (!disabled) removeItem(itemValue);
                                    }}
                                    className="ml-1 text-gray-400 hover:text-white focus:outline-none"
                                    disabled={disabled}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                                        <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                                    </svg>
                                </button>
                            </div>
                        );
                    })}

                    <input
                        id={`${id}-input`}
                        type="text"
                        value={inputValue}
                        onChange={e => setInputValue(e.target.value)}
                        onFocus={() => setIsOpen(true)}
                        onBlur={() => setTimeout(() => setIsOpen(false), 200)}
                        onKeyDown={handleKeyDown}
                        placeholder={value.length === 0 ? placeholder : ''}
                        disabled={disabled}
                        className="flex-grow min-w-24 bg-transparent border-none focus:outline-none focus:ring-0 text-white placeholder-gray-400 p-1"
                    />
                </div>

                {isOpen && filteredOptions.length > 0 && !disabled && (
                    <div className="absolute z-10 mt-1 w-full max-h-60 overflow-auto rounded-md bg-gray-700 border border-gray-600 shadow-lg">
                        {filteredOptions.map(option => (
                            <div
                                key={option.value}
                                onClick={() => addItem(option.value)}
                                className="px-3 py-2 text-white hover:bg-gray-600 cursor-pointer text-sm"
                            >
                                {option.label}
                            </div>
                        ))}
                    </div>
                )}

                {isOpen && inputValue && allowCustomValues && !options.some(o => o.label.toLowerCase() === inputValue.toLowerCase()) && (
                    <div className="absolute z-10 mt-1 w-full rounded-md bg-gray-700 border border-gray-600 shadow-lg">
                        <div
                            onClick={() => addItem(inputValue)}
                            className="px-3 py-2 text-white hover:bg-gray-600 cursor-pointer text-sm"
                        >
                            Add "{inputValue}"
                        </div>
                    </div>
                )}
            </div>
        </FormField>
    );
} 