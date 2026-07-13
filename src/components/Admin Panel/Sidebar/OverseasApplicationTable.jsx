import React from 'react';
import { Eye, Edit, History, Trash2, Mail, Link as LinkIcon, DollarSign, CheckCircle, Clock } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

const OverseasApplicationTable = ({
    leads,
    onEdit,
    onDelete,
    onViewHistory,
    onViewRemarks,
    onComposeMail,
    navigate,
    location,
    selectedLeadSet = new Set(),
    onToggleSelectLead,
    allVisibleSelected = false,
    onToggleSelectAllVisible
}) => {
    // Utility for status styling
    const getStatusStyle = (status) => {
        switch (status) {
            case 'New': return 'bg-blue-100 text-blue-800';
            case 'Follow Up': return 'bg-yellow-100 text-yellow-800';
            case 'Waiting for Confirmation': return 'bg-orange-100 text-orange-800';
            case 'Enrolled': return 'bg-emerald-100 text-emerald-800';
            case 'Dropped': return 'bg-red-100 text-red-800';
            case 'Invalid': return 'bg-slate-100 text-slate-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
            <table className="w-full text-left border-collapse bg-white">
                <thead>
                    <tr className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200">
                        <th className="p-3.5 border-r border-slate-200 w-12 text-center">
                            <input
                                type="checkbox"
                                checked={allVisibleSelected}
                                onChange={onToggleSelectAllVisible}
                                aria-label="Select all applications"
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                        </th>
                        <th className="p-3.5 border-r border-slate-200 w-12 text-center">ID</th>
                        <th className="p-3.5 border-r border-slate-200 min-w-[200px]">Student Name</th>
                        <th className="p-3.5 border-r border-slate-200 min-w-[200px]">University Name</th>
                        <th className="p-3.5 border-r border-slate-200 min-w-[200px]">Course Name</th>
                        <th className="p-3.5 border-r border-slate-200 min-w-[150px]">Status</th>
                        <th className="p-3.5 border-r border-slate-200 min-w-[100px]">Date Added</th>
                        <th className="p-3.5 border-r border-slate-200 min-w-[100px]">Modified Date</th>
                        <th className="p-3.5 text-center min-w-[100px]">Action</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {leads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-blue-50/30 transition-colors group">
                            <td className="p-3 border-r border-slate-50 text-center">
                                <input
                                    type="checkbox"
                                    checked={selectedLeadSet.has(lead.id)}
                                    onChange={() => onToggleSelectLead?.(lead.id)}
                                    aria-label={`Select application ${lead.student_name || lead.id}`}
                                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                />
                            </td>

                            {/* ID */}
                            <td className="p-3 border-r border-slate-50 text-center">
                                <span className="text-xs font-bold text-blue-600">
                                    {lead.lead_code || lead.id}
                                </span>
                            </td>

                            {/* Student Name */}
                            <td className="p-3 border-r border-slate-50 align-top">
                                <div className="space-y-1.5">
                                    <p className="text-[11.5px] font-bold text-slate-800 uppercase leading-tight">
                                        {lead.student_name || "-"}
                                    </p>
                                    <div className="space-y-0.5">
                                        <p className="text-[10px] font-semibold text-slate-400">Passport No:</p>
                                        <p className="text-[11px] font-bold text-slate-700">{lead.passport_no || lead.passport_number || "-"}</p>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] font-semibold text-slate-400">Student ID:</span>
                                        <span className="text-[11px] font-bold text-slate-700">{lead.university_student_id || "-"}</span>
                                    </div>
                                </div>
                            </td>

                            {/* University Name */}
                            <td className="p-3 border-r border-slate-50 align-top">
                                <div className="space-y-2">
                                    <p className="text-[11.5px] font-bold text-slate-800">
                                        {lead.university_name || "-"}
                                    </p>
                                    <div className="space-y-1 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">URM Details:</p>
                                        <p className="text-[11px] font-bold text-slate-700">{lead.urm_name || "-"}</p>
                                        <p className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                                            {lead.urm_phone || "-"}
                                        </p>
                                    </div>
                                </div>
                            </td>

                            {/* Course Name */}
                            <td className="p-3 border-r border-slate-50 align-top">
                                <div className="space-y-2">
                                    <p className="text-[11.5px] font-bold text-blue-700 leading-snug">
                                        {lead.course_name || "-"}
                                    </p>
                                    <div className="space-y-0.5">
                                        <p className="text-[10px] font-semibold text-slate-400">Intake:</p>
                                        <p className="text-[11px] font-bold text-slate-700">{lead.intake || "-"}</p>
                                    </div>
                                </div>
                            </td>

                            {/* Status */}
                            <td className="p-3 border-r border-slate-50 align-top">
                                <div className="space-y-2.5">
                                    <div>
                                        <p className="text-[10px] font-semibold text-slate-400 mb-0.5">Pipeline Status:</p>
                                        <span className="inline-block px-2 py-1 bg-amber-50 text-amber-700 text-[10px] font-bold rounded border border-amber-100 leading-none whitespace-normal break-words max-w-[140px]">
                                            {lead.overseas_pipeline_status || "-"}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-semibold text-slate-400 mb-0.5">Primary Status:</p>
                                        <span className="inline-block px-2 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold rounded border border-blue-100 leading-none">
                                            {lead.primary_status || lead.status || "-"}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-semibold text-slate-400 mb-0.5">Secondary Status:</p>
                                        <span className="inline-block px-2 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded border border-indigo-100 leading-none whitespace-normal break-words max-w-[140px]">
                                            {lead.secondary_status || "-"}
                                        </span>
                                    </div>
                                </div>
                            </td>

                            {/* Date Added */}
                            <td className="p-3 border-r border-slate-50 align-top">
                                <p className="text-[11px] font-bold text-slate-600 whitespace-pre-line leading-relaxed">
                                    {new Date(lead.created_at).toLocaleString('en-GB', {
                                        day: '2-digit', month: '2-digit', year: 'numeric',
                                        hour: 'numeric', minute: '2-digit', hour12: true
                                    }).replace(', ', '\n')}
                                </p>
                            </td>

                            {/* Modified Date */}
                            <td className="p-3 border-r border-slate-50 align-top">
                                <p className="text-[11px] font-bold text-slate-600 whitespace-pre-line leading-relaxed flex items-start gap-1">
                                    {lead.updated_at ? new Date(lead.updated_at).toLocaleString('en-GB', {
                                        day: '2-digit', month: '2-digit', year: 'numeric',
                                        hour: 'numeric', minute: '2-digit', hour12: true
                                    }).replace(', ', '\n') : '-'}
                                </p>
                            </td>

                            {/* Action */}
                            <td className="p-3 align-top">
                                <div className="flex flex-col items-center justify-center gap-2">
                                    <button
                                        onClick={() => navigate(`/portal/domain/${location.pathname.split('/').pop()}/lead/${lead.id}`)}
                                        className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-full transition-colors"
                                        title="View Details"
                                    >
                                        <Eye size={16} />
                                    </button>
                                    <button
                                        onClick={() => onViewHistory(lead.id, lead.student_name)}
                                        className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded-full transition-colors"
                                        title="View History"
                                    >
                                        <History size={16} />
                                    </button>
                                    <button
                                        onClick={() => onEdit(lead)}
                                        className="p-1.5 text-emerald-600 hover:bg-emerald-100 rounded-full transition-colors"
                                        title="Edit Application"
                                    >
                                        <Edit size={16} />
                                    </button>
                                    <button
                                        onClick={() => onDelete(lead.id, lead.student_name)}
                                        className="p-1.5 text-red-600 hover:bg-red-100 rounded-full transition-colors"
                                        title="Delete Application"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                    {leads.length === 0 && (
                        <tr>
                            <td colSpan="9" className="p-8 text-center text-slate-400 text-sm font-bold uppercase tracking-wider">
                                No applications found in this view.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default OverseasApplicationTable;
