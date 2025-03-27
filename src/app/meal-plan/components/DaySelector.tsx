import React from 'react';

interface DaySelectorProps {
    days: string[];
    selectedDay: string;
    onSelectDay: (day: string) => void;
}

export default function DaySelector({ days, selectedDay, onSelectDay }: DaySelectorProps) {
    return (
        <div className="flex flex-wrap gap-2 mb-6">
            {days.map((day) => (
                <button
                    key={day}
                    onClick={() => onSelectDay(day)}
                    className={`py-2 px-4 rounded-md transition-colors ${selectedDay === day
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600'
                        }`}
                >
                    {day}
                </button>
            ))}
        </div>
    );
} 