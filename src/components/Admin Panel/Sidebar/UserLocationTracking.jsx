import React, { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { Search, RefreshCcw, Globe } from 'lucide-react';
import { API_BASE_URL_PORTAL } from '../../../apiConfig';
import { formatToLocalDateTime } from '../../../utils/timeUtils';

const UserLocationTracking = ({ user }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/location-tracking`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch data');
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch location tracking data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredUsers = useMemo(() => {
    if (!searchTerm) return users;
    const term = searchTerm.toLowerCase();
    return users.filter(u => 
      (u.name && u.name.toLowerCase().includes(term)) ||
      (u.employee_id && u.employee_id.toLowerCase().includes(term)) ||
      (u.email && u.email.toLowerCase().includes(term)) ||
      (u.last_login_location && u.last_login_location.toLowerCase().includes(term)) ||
      (u.last_login_ip && u.last_login_ip.toLowerCase().includes(term))
    );
  }, [users, searchTerm]);

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const currentItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredUsers.slice(start, start + itemsPerPage);
  }, [filteredUsers, currentPage, itemsPerPage]);

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
            <Globe size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Login History Log</h1>
            <p className="text-sm text-slate-500 font-medium mt-1">Chronological record of all CRM login events</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={fetchData}
            className="p-2.5 bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
            title="Refresh Data"
          >
            <RefreshCcw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <div className="relative flex-grow md:flex-grow-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text" 
              placeholder="Search users or location..."
              className="w-full md:w-64 pl-10 pr-4 py-2.5 bg-slate-50 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500 transition-shadow placeholder:text-slate-400 font-medium"
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-black border-b border-slate-100 tracking-wider">
              <tr>
                <th className="p-4">Employee ID</th>
                <th className="p-4">User Details</th>
                <th className="p-4">Role / Tier</th>
                <th className="p-4">IP Address</th>
                <th className="p-4">Location</th>
                <th className="p-4">Login Time</th>
                <th className="p-4 text-center">Current Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentItems.map((u) => (
                <tr key={u.log_id || u.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 font-bold text-slate-700">{u.employee_id || '-'}</td>
                  <td className="p-4">
                    <div className="font-bold text-slate-800">{u.name}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="p-4">
                    <div className="font-bold text-slate-700">{u.role}</div>
                    <div className="text-[10px] text-teal-600 uppercase font-black tracking-wider">{u.tier || u.user_type}</div>
                  </td>
                  <td className="p-4 font-medium text-slate-600 font-mono text-xs bg-slate-50 px-2 rounded">
                    {u.last_login_ip || 'Unknown'}
                  </td>
                  <td className="p-4 font-bold text-slate-600">
                    {u.last_login_location || 'Unknown Location'}
                  </td>
                  <td className="p-4 text-xs text-slate-500 font-medium">
                    {u.last_active_at ? formatToLocalDateTime(u.last_active_at) : 'Never'}
                  </td>
                  <td className="p-4 text-center">
                    {(() => {
                      const isActive = u.seconds_since_active !== null && u.seconds_since_active < 300;
                      return (
                        <div className="flex items-center justify-center gap-1.5">
                          <div className={`w-2 h-2 rounded-full ${isActive ? "bg-emerald-500 animate-pulse" : "bg-red-500"}`} />
                          <span className={`text-[10px] font-black uppercase tracking-tight ${isActive ? "text-emerald-700" : "text-red-600"}`}>
                            {isActive ? "Online" : "Offline"}
                          </span>
                        </div>
                      );
                    })()}
                  </td>
                </tr>
              ))}
              {currentItems.length === 0 && (
                <tr>
                  <td colSpan="7" className="p-12 text-center text-slate-400 font-medium">
                    {loading ? "Loading data..." : "No tracking data found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Details */}
        <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 bg-slate-50/50">
          <div>
            Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredUsers.length)} to {Math.min(currentPage * itemsPerPage, filteredUsers.length)} of {filteredUsers.length} login events
          </div>
          <div className="flex gap-2">
            <button 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => prev - 1)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-50 font-medium transition-colors bg-white text-slate-700"
            >
              Previous
            </button>
            <button 
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => setCurrentPage(prev => prev + 1)}
              className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-50 font-medium transition-colors bg-white text-slate-700"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserLocationTracking;
