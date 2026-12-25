import React from 'react';
import ToggleDarkMode from '../hooks/ToggleDarkMode';


export default function UserPage() {
    return (
        <div className="min-h-screen w-full flex flex-col justify-start items-center bg-gradient-to-b from-blue-50 dark:from-gray-700 to-blue-400 dark:to-gray-900 transition-colors duration-500 w-full">
            <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-200 mt-10">Page Utilisateur</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-4">Bienvenue sur votre page utilisateur.</p>
            <div className="mt-6">
                <ToggleDarkMode />
            </div>
        </div>
    );  
}