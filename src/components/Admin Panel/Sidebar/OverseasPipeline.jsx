import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaUserGraduate, FaChevronRight, FaRegClock, FaCheckCircle, FaSpinner, FaMapMarkerAlt } from 'react-icons/fa';
import toast from 'react-hot-toast';

const API_BASE_URL_PORTAL = import.meta.env.VITE_API_BASE_URL_PORTAL || 'http://localhost:5005';

const PIPELINE_STAGES = [
    'Document Collection',
    'University Applied',
    'Offer Received',
    'CAS / I-20 Processing',
    'Visa Processing',
    'Visa Approved'
];

const PIPELINE_OPTIONS = [
    ...PIPELINE_STAGES,
    'Completed'
];

const STAGE_COLORS = {
    'Document Collection': 'bg-gray-100 border-gray-300 text-gray-700',
    'University Applied': 'bg-blue-50 border-blue-200 text-blue-700',
    'Offer Received': 'bg-indigo-50 border-indigo-200 text-indigo-700',
    'CAS / I-20 Processing': 'bg-purple-50 border-purple-200 text-purple-700',
    'Visa Processing': 'bg-yellow-50 border-yellow-200 text-yellow-700',
    'Visa Approved': 'bg-green-50 border-green-200 text-green-700'
};

const STAGE_ICONS = {
    'Document Collection': <FaRegClock />,
    'University Applied': <FaUserGraduate />,
    'Offer Received': <FaCheckCircle />,
    'CAS / I-20 Processing': <FaSpinner className="animate-spin" />,
    'Visa Processing': <FaMapMarkerAlt />,
    'Visa Approved': <FaCheckCircle className="text-green-500" />
};

export default function OverseasPipeline() {
    const [leads, setLeads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);

    useEffect(() => {
        fetchPipelineLeads();
    }, []);

    const fetchPipelineLeads = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL_PORTAL}/api/overseas-pipeline`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            setLeads(data.data || []);
        } catch (error) {
            console.error("Error fetching pipeline:", error);
            toast.error("Failed to fetch pipeline data");
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = async (leadId, newStatus) => {
        try {
            setUpdatingId(leadId);
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/pipeline-status`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify({ status: newStatus })
            });

            if (!response.ok) {
                throw new Error('Update failed');
            }
            
            if (newStatus === 'Completed') {
                setLeads(prev => prev.filter(lead => lead.id !== leadId));
                toast.success('Candidate closed as completed');
            } else {
                setLeads(prev => prev.map(lead => 
                    lead.id === leadId ? { ...lead, overseas_pipeline_status: newStatus } : lead
                ));
                toast.success(`Moved to ${newStatus}`);
            }
        } catch (error) {
            console.error("Update failed:", error);
            toast.error("Failed to update status");
        } finally {
            setUpdatingId(null);
        }
    };

    // Group leads by stage
    const groupedLeads = PIPELINE_STAGES.reduce((acc, stage) => {
        acc[stage] = leads.filter(l => (l.overseas_pipeline_status || 'Document Collection') === stage);
        return acc;
    }, {});

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50">
                <div className="flex flex-col items-center">
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
                    <p className="mt-4 text-lg font-medium text-gray-600">Loading Pipeline...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-80px)] overflow-hidden bg-gray-100/50 p-6 flex flex-col">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">Overseas Application Pipeline</h1>
                    <p className="text-sm text-gray-500 mt-1">Track enrolled candidates through processing and visa stages.</p>
                </div>
                <div className="flex items-center gap-4 text-sm font-medium">
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-blue-800">
                        Total Candidates: {leads.length}
                    </span>
                </div>
            </div>

            {/* Kanban Board Container */}
            <div className="flex flex-1 overflow-x-auto overflow-y-hidden pb-4 space-x-4 snap-x">
                {PIPELINE_STAGES.map((stage) => (
                    <div key={stage} className="flex h-full w-80 flex-shrink-0 flex-col rounded-xl bg-white shadow-sm border border-gray-200 snap-center">
                        {/* Column Header */}
                        <div className={`flex items-center justify-between rounded-t-xl border-b px-4 py-3 ${STAGE_COLORS[stage]}`}>
                            <div className="flex items-center gap-2 font-semibold">
                                {STAGE_ICONS[stage]}
                                <span>{stage}</span>
                            </div>
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/50 text-xs font-bold shadow-sm">
                                {groupedLeads[stage].length}
                            </span>
                        </div>

                        {/* Column Content */}
                        <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                            <AnimatePresence>
                                {groupedLeads[stage].map((lead) => (
                                    <motion.div
                                        key={lead.id}
                                        layout
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className={`group relative rounded-lg border bg-white p-4 shadow-sm transition-all hover:shadow-md ${updatingId === lead.id ? 'opacity-50' : ''}`}
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className="font-semibold text-gray-900 truncate pr-2" title={lead.student_name}>
                                                {lead.student_name}
                                            </h3>
                                            <span className="text-xs font-mono text-gray-400">#{lead.lead_code}</span>
                                        </div>
                                        
                                        <div className="text-xs text-gray-600 mb-3 space-y-1">
                                            <p className="truncate">🎯 {lead.interested_in || 'N/A'}</p>
                                            <p>👤 {lead.assigned_to_name || 'Unassigned'}</p>
                                        </div>

                                        {/* Status Changer Dropdown */}
                                        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                                            <span className="text-[10px] font-medium uppercase tracking-wider text-gray-400">Move to:</span>
                                            <select
                                                className="text-xs bg-gray-50 border border-gray-200 rounded px-2 py-1 outline-none focus:border-blue-500 cursor-pointer"
                                                value={stage}
                                                onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                                                disabled={updatingId === lead.id}
                                            >
                                                {PIPELINE_OPTIONS.map((s, idx) => (
                                                    <option key={s} value={s} disabled={s === stage}>
                                                        {idx + 1}. {s}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                            
                            {groupedLeads[stage].length === 0 && (
                                <div className="flex h-32 items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-gray-50/50">
                                    <span className="text-sm font-medium text-gray-400">No candidates</span>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
            
            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #cbd5e1;
                    border-radius: 4px;
                }
                .custom-scrollbar:hover::-webkit-scrollbar-thumb {
                    background: #94a3b8;
                }
            `}</style>
        </div>
    );
}
