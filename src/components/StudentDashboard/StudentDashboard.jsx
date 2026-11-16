import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import Overview from './Overview';

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-6">
          {activeTab === 'overview' && <Overview />}
          {activeTab === 'applications' && <div className="p-6"><h2 className="text-2xl font-bold mb-4 text-gray-800">My Applications</h2><p className="text-gray-600">Track your university applications here.</p></div>}
          {activeTab === 'shortlist' && <div className="p-6"><h2 className="text-2xl font-bold mb-4 text-gray-800">Shortlisted Courses</h2><p className="text-gray-600">Courses and universities you have saved.</p></div>}
          {activeTab === 'ielts' && <div className="p-6"><h2 className="text-2xl font-bold mb-4 text-gray-800">IELTS Preparation</h2><p className="text-gray-600">Access your test dates and preparation materials.</p></div>}
          {activeTab === 'events' && <div className="p-6"><h2 className="text-2xl font-bold mb-4 text-gray-800">Upcoming Events</h2><p className="text-gray-600">Webinars and education fairs.</p></div>}
          {activeTab === 'profile' && <div className="p-6"><h2 className="text-2xl font-bold mb-4 text-gray-800">My Profile</h2><p className="text-gray-600">Manage your personal information and documents.</p></div>}
        </main>
      </div>
    </div>
  );
}
