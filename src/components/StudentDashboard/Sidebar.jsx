import React from 'react';
import { 
  HomeIcon, 
  DocumentTextIcon, 
  BookmarkIcon, 
  AcademicCapIcon, 
  CalendarIcon,
  UserIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';

const navItems = [
  { id: 'overview', label: 'Overview', icon: HomeIcon },
  { id: 'applications', label: 'My Applications', icon: DocumentTextIcon },
  { id: 'shortlist', label: 'Shortlist', icon: BookmarkIcon },
  { id: 'ielts', label: 'IELTS', icon: AcademicCapIcon },
  { id: 'events', label: 'Events', icon: CalendarIcon },
  { id: 'profile', label: 'Profile', icon: UserIcon },
];

export default function Sidebar({ activeTab, setActiveTab }) {
  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col shadow-sm hidden md:flex">
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <h1 className="text-xl font-bold text-blue-900 tracking-tight">Student Portal</h1>
      </div>
      
      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-3">
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors duration-150 ${
                  activeTab === item.id 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <item.icon className={`mr-3 h-5 w-5 flex-shrink-0 ${activeTab === item.id ? 'text-blue-700' : 'text-gray-400'}`} />
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      
      <div className="p-4 border-t border-gray-200">
        <button className="flex items-center w-full px-3 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 transition-colors">
          <Cog6ToothIcon className="mr-3 h-5 w-5 text-gray-400" />
          Settings
        </button>
      </div>
    </aside>
  );
}
