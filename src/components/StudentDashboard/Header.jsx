import React from 'react';
import { BellIcon, Bars3Icon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

export default function Header() {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
      <div className="flex items-center justify-between px-4 sm:px-6 h-16">
        <div className="flex items-center flex-1">
          <button className="md:hidden text-gray-500 hover:text-gray-700 p-2 -ml-2 mr-2">
            <Bars3Icon className="h-6 w-6" />
          </button>
          
          <div className="max-w-md w-full hidden sm:block">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-gray-50 placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-colors"
                placeholder="Search universities, courses..."
              />
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <button className="relative p-2 text-gray-400 hover:text-gray-500 transition-colors">
            <BellIcon className="h-6 w-6" />
            <span className="absolute top-1.5 right-1.5 block h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
          </button>
          
          <div className="flex items-center space-x-3 border-l border-gray-200 pl-4">
            <div className="flex flex-col text-right hidden sm:block">
              <span className="text-sm font-medium text-gray-700">Student Name</span>
              <span className="text-xs text-gray-500">Applicant</span>
            </div>
            <img
              className="h-9 w-9 rounded-full bg-gray-300 border border-gray-200"
              src="https://ui-avatars.com/api/?name=Student+Name&background=0D8ABC&color=fff"
              alt="Profile"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
