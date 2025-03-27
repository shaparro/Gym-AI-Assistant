'use client';

import React from 'react';

interface FormSectionProps {
    title: string;
    description?: string;
    children: React.ReactNode;
    collapsible?: boolean;
}

export default function FormSection({ title, description, children, collapsible = true }: FormSectionProps) {
    const [isOpen, setIsOpen] = React.useState(true);

    return (
        <div className="bg-gray-800 rounded-lg shadow-md mb-6 overflow-hidden">
            <div
                className={`px-6 py-4 bg-gray-700 flex justify-between items-center ${collapsible ? 'cursor-pointer' : ''}`}
                onClick={collapsible ? () => setIsOpen(!isOpen) : undefined}
            >
                <div>
                    <h2 className="text-xl font-semibold text-white">{title}</h2>
                    {description && <p className="text-gray-300 text-sm mt-1">{description}</p>}
                </div>
                {collapsible && (
                    <button type="button" className="text-gray-300 hover:text-white">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                            stroke="currentColor"
                            className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                        </svg>
                    </button>
                )}
            </div>
            <div className={`px-6 py-5 ${isOpen ? 'block' : 'hidden'}`}>
                {children}
            </div>
        </div>
    );
} 