import React from 'react';
import { 
  CheckCircleIcon, 
  ClockIcon, 
  ExclamationCircleIcon,
  ArrowRightIcon,
  AcademicCapIcon,
  GlobeAltIcon,
  DocumentCheckIcon
} from '@heroicons/react/24/outline';

export default function Overview() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">Welcome back, Student! 👋</h2>
          <p className="text-blue-100 max-w-xl text-sm md:text-base mb-6">
            Your study abroad journey is on track. You have 2 pending tasks to complete your application for the Fall 2026 intake.
          </p>
          <button className="bg-white text-blue-700 px-5 py-2.5 rounded-lg font-medium text-sm hover:bg-blue-50 transition-colors inline-flex items-center shadow-sm">
            Resume Application <ArrowRightIcon className="ml-2 w-4 h-4" />
          </button>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-x-1/4 translate-y-1/4">
          <GlobeAltIcon className="w-64 h-64" />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Applications', value: '3', sub: '2 processing, 1 draft', icon: DocumentCheckIcon, color: 'text-blue-600', bg: 'bg-blue-100' },
          { label: 'Shortlisted', value: '12', sub: 'Courses & Universities', icon: AcademicCapIcon, color: 'text-indigo-600', bg: 'bg-indigo-100' },
          { label: 'Profile Score', value: '85%', sub: 'Excellent', icon: CheckCircleIcon, color: 'text-green-600', bg: 'bg-green-100' },
          { label: 'Next Deadline', value: '15 Nov', sub: 'University of Sydney', icon: ClockIcon, color: 'text-orange-600', bg: 'bg-orange-100' },
        ].map((stat, i) => (
          <div key={i} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-2 rounded-lg ${stat.bg} ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">{stat.label}</p>
              <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
              <p className="text-xs text-gray-500 mt-1">{stat.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Applications */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h3 className="font-bold text-gray-800">Recent Applications</h3>
            <button className="text-sm text-blue-600 font-medium hover:text-blue-700">View All</button>
          </div>
          <div className="p-0">
            <ul className="divide-y divide-gray-100">
              {[
                { uni: 'University of Melbourne', course: 'Master of Data Science', status: 'Under Review', statusColor: 'text-blue-700 bg-blue-50 ring-blue-600/20', date: 'Oct 12, 2026' },
                { uni: 'University of Sydney', course: 'Master of Computer Science', status: 'Action Required', statusColor: 'text-orange-700 bg-orange-50 ring-orange-600/20', date: 'Oct 05, 2026' },
                { uni: 'UNSW Sydney', course: 'Master of IT', status: 'Draft', statusColor: 'text-gray-600 bg-gray-50 ring-gray-500/10', date: 'Sep 28, 2026' }
              ].map((app, i) => (
                <li key={i} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center flex-shrink-0 text-xl">
                        🎓
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900">{app.course}</h4>
                        <p className="text-sm text-gray-500 mt-0.5">{app.uni}</p>
                        <p className="text-xs text-gray-400 mt-1">Submitted: {app.date}</p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${app.statusColor}`}>
                      {app.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action Items */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm flex flex-col">
          <div className="px-6 py-5 border-b border-gray-100 bg-gray-50/50">
            <h3 className="font-bold text-gray-800">Action Required</h3>
          </div>
          <div className="p-6 flex-1">
            <div className="space-y-4">
              
              <div className="flex gap-3 items-start">
                <ExclamationCircleIcon className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Upload Transcript</h4>
                  <p className="text-xs text-gray-500 mt-1">University of Sydney requires your final semester transcript.</p>
                  <button className="text-xs font-medium text-blue-600 hover:text-blue-700 mt-2">Upload Document</button>
                </div>
              </div>
              
              <div className="flex gap-3 items-start pt-4 border-t border-gray-100">
                <ExclamationCircleIcon className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Book IELTS Test</h4>
                  <p className="text-xs text-gray-500 mt-1">Your target universities require an IELTS score of 6.5+.</p>
                  <button className="text-xs font-medium text-blue-600 hover:text-blue-700 mt-2">Find Test Centers</button>
                </div>
              </div>
              
            </div>
          </div>
          <div className="p-4 border-t border-gray-100 bg-gray-50 mt-auto rounded-b-xl">
             <button className="w-full text-center text-sm font-medium text-gray-700 hover:text-gray-900">View All Tasks</button>
          </div>
        </div>
        
      </div>
    </div>
  );
}
