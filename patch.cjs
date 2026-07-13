const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'components', 'Admin Panel', 'Sidebar', 'Domain.jsx');
let content = fs.readFileSync(filePath, 'utf8');

// Normalize line endings
content = content.replace(/\r\n/g, '\n');

// 1. Add imports
content = content.replace(
    /import \{([^\}]+)\} from 'lucide-react';/,
    `import {$1, Upload} from 'lucide-react';`
);

content = content.replace(
    /import LoadingScreen from '\.\.\/Layout\/LoadingScreen';/,
    `import LoadingScreen from '../Layout/LoadingScreen';\nimport OverseasApplicationTable from './OverseasApplicationTable';`
);

// 2. Add tableDisplayMode state
content = content.replace(
    /const \[sourceTypeFilter, setSourceTypeFilter\] = useState\('All'\);/,
    `const [sourceTypeFilter, setSourceTypeFilter] = useState('All');\n    const [tableDisplayMode, setTableDisplayMode] = useState('enquiries');\n    const [pipelineModalState, setPipelineModalState] = useState({ show: false, status: '', universityName: '', courseName: '', remarks: '', file: null });`
);

// 3. Update toggle button near Reset/Refresh (look for resetFilters)
content = content.replace(
    /<div className="flex items-center gap-2 h-\[34px\]">\n\s*<button\n\s*onClick=\{resetFilters\}/,
    `<div className="flex items-center gap-2 h-[34px]">\n                        {domain?.toLowerCase().includes('overseas') && (\n                            <button\n                                onClick={() => setTableDisplayMode(tableDisplayMode === 'enquiries' ? 'applications' : 'enquiries')}\n                                className={\`px-4 py-2 h-full rounded-xl text-xs font-bold transition-colors shadow-sm \${tableDisplayMode === 'applications' ? 'bg-amber-600 text-white hover:bg-amber-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}\`}\n                            >\n                                {tableDisplayMode === 'enquiries' ? 'View Applications' : 'View Enquiries'}\n                            </button>\n                        )}\n                        <button\n                            onClick={resetFilters}`
);

// 4. Update the main table rendering to support OverseasApplicationTable
content = content.replace(
    /<div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">\n\s*<div className=\{`overflow-x-auto \$\{filteredLeads\.length > 10 \? 'max-h-\[70vh\] overflow-y-auto' : ''\}`\}>\n\s*<table className="w-full text-left text-sm border-collapse">/,
    `<div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">\n                {tableDisplayMode === 'applications' ? (\n                    <OverseasApplicationTable \n                        leads={filteredLeads.filter(l => ['Enrolled', 'Visa Approved', 'Visa Processing', 'Offer Received', 'University Applied', 'CAS / I-20 Processing', 'Document Collection'].includes(l.status) || l.overseas_pipeline_status)}\n                        onEdit={handleEditLead}\n                        onDelete={deleteLead}\n                        onViewHistory={fetchLeadHistory}\n                        onViewRemarks={fetchLeadRemarksHistory}\n                        onComposeMail={openComposeMail}\n                        navigate={navigate}\n                        location={location}\n                    />\n                ) : (\n                <div className={\`overflow-x-auto \${filteredLeads.length > 10 ? 'max-h-[70vh] overflow-y-auto' : ''}\`}>\n                    <table className="w-full text-left text-sm border-collapse">`
);

// Close the wrapper for the original table
content = content.replace(
    /<\/table>\n\s*<\/div>\n\s*<Pagination/,
    `</table>\n                </div>\n                )}\n                <Pagination`
);

// 5. Rewrite bulkUpdatePipeline
const bulkUpdatePipelineOld = `    const bulkUpdatePipeline = async () => {
        if (selectedLeadIds.length === 0) return;
        if (!bulkPipelineStatus) {
            toast.error("Please select a pipeline status");
            return;
        }

        const confirmed = await confirmToast(
            \`Move \${selectedLeadIds.length} lead(s) to "\${bulkPipelineStatus}"?\`,
            "Update Pipeline"
        );
        if (!confirmed) return;

        const tid = toast.loading(\`Updating \${selectedLeadIds.length} lead(s)...\`);
        try {
            const res = await fetch(\`\${API_BASE_URL_PORTAL}/api/leads/bulk-pipeline-status\`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': \`Bearer \${localStorage.getItem('token')}\`
                },
                body: JSON.stringify({
                    leadIds: selectedLeadIds,
                    status: bulkPipelineStatus
                })
            });

            if (res.ok) {
                toast.success(\`\${selectedLeadIds.length} leads updated\`, { id: tid });
                setSelectedLeadIds([]);
                setBulkPipelineStatus("");
                fetchDomainData(data.page, pageSize);
            } else {
                const error = await res.json().catch(() => ({}));
                toast.error(error.error || "Bulk update failed", { id: tid });
            }
        } catch {
            toast.error("Bulk update failed", { id: tid });
        }
    };`;

const bulkUpdatePipelineNew = `    const bulkUpdatePipeline = async () => {
        if (selectedLeadIds.length === 0) return;
        if (!bulkPipelineStatus) {
            toast.error("Please select a pipeline status");
            return;
        }
        
        setPipelineModalState({
            show: true,
            status: bulkPipelineStatus,
            universityName: "",
            courseName: "",
            remarks: "",
            file: null
        });
    };

    const submitPipelineUpdate = async () => {
        const { status, universityName, courseName, remarks, file } = pipelineModalState;
        
        if (status === 'University Applied' && (!universityName || !courseName)) {
            toast.error("University and Course names are required");
            return;
        }

        const tid = toast.loading(\`Updating \${selectedLeadIds.length} lead(s) to \${status}...\`);
        
        try {
            const res = await fetch(\`\${API_BASE_URL_PORTAL}/api/leads/bulk-pipeline-status\`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': \`Bearer \${localStorage.getItem('token')}\`
                },
                body: JSON.stringify({
                    leadIds: selectedLeadIds,
                    status: status,
                    university_name: universityName,
                    course_name: courseName,
                    remarks: remarks
                })
            });

            if (!res.ok) {
                const error = await res.json().catch(() => ({}));
                throw new Error(error.error || "Bulk update failed");
            }

            if (file) {
                let docCategory = 'Other';
                if (status === 'Offer Received') docCategory = 'Offer Letter';
                else if (status === 'CAS / I-20 Processing') docCategory = 'CAS Document';
                else if (status === 'Visa Processing' || status === 'Visa Approved') docCategory = 'Visa Document';
                
                toast.loading(\`Uploading document for \${selectedLeadIds.length} candidate(s)...\`, { id: tid });
                
                for (const leadId of selectedLeadIds) {
                    const formData = new FormData();
                    formData.append('file', file);
                    formData.append('category', docCategory);
                    formData.append('remarks', remarks || \`Document uploaded during pipeline update to \${status}\`);
                    
                    await fetch(\`\${API_BASE_URL_PORTAL}/api/leads/\${leadId}/documents/upload\`, {
                        method: 'POST',
                        headers: {
                            'Authorization': \`Bearer \${localStorage.getItem('token')}\`
                        },
                        body: formData
                    });
                }
            }

            toast.success(\`\${selectedLeadIds.length} leads updated successfully\`, { id: tid });
            setSelectedLeadIds([]);
            setBulkPipelineStatus("");
            setPipelineModalState({ ...pipelineModalState, show: false });
            fetchDomainData(data.page, pageSize);
        } catch (err) {
            toast.error(err.message || "Bulk update failed", { id: tid });
        }
    };`;

content = content.replace(bulkUpdatePipelineOld, bulkUpdatePipelineNew);

// 6. Add extra fields in the edit modal
const editModalOld = `                                <input
                                    className="w-full p-2 border rounded-lg text-sm mb-3"
                                    value={selectedLead.intake || ''}
                                    onChange={(e) => setSelectedLead({ ...selectedLead, intake: e.target.value })}
                                    placeholder="e.g. Sept 2026"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase">Remarks</label>`;

const editModalNew = `                                <input
                                    className="w-full p-2 border rounded-lg text-sm mb-3"
                                    value={selectedLead.intake || ''}
                                    onChange={(e) => setSelectedLead({ ...selectedLead, intake: e.target.value })}
                                    placeholder="e.g. Sept 2026"
                                />
                            </div>
                            
                            {domain?.toLowerCase().includes('overseas') && (
                                <>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[10px] font-black text-slate-400 uppercase">Passport No</label>
                                            <input
                                                className="w-full p-2 border rounded-lg text-sm"
                                                value={selectedLead.passport_no || ''}
                                                onChange={(e) => setSelectedLead({ ...selectedLead, passport_no: e.target.value })}
                                                placeholder="e.g. W8138881"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-slate-400 uppercase">Student ID (Uni)</label>
                                            <input
                                                className="w-full p-2 border rounded-lg text-sm"
                                                value={selectedLead.university_student_id || ''}
                                                onChange={(e) => setSelectedLead({ ...selectedLead, university_student_id: e.target.value })}
                                                placeholder="e.g. 1136165"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[10px] font-black text-slate-400 uppercase">University Name</label>
                                            <input
                                                className="w-full p-2 border rounded-lg text-sm"
                                                value={selectedLead.university_name || ''}
                                                onChange={(e) => setSelectedLead({ ...selectedLead, university_name: e.target.value })}
                                                placeholder="e.g. Coventry University"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-slate-400 uppercase">Course Name</label>
                                            <input
                                                className="w-full p-2 border rounded-lg text-sm"
                                                value={selectedLead.course_name || ''}
                                                onChange={(e) => setSelectedLead({ ...selectedLead, course_name: e.target.value })}
                                                placeholder="e.g. Nursing MSc"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[10px] font-black text-slate-400 uppercase">URM Name</label>
                                            <input
                                                className="w-full p-2 border rounded-lg text-sm"
                                                value={selectedLead.urm_name || ''}
                                                onChange={(e) => setSelectedLead({ ...selectedLead, urm_name: e.target.value })}
                                                placeholder="e.g. Vikash Kumar"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-slate-400 uppercase">URM Phone</label>
                                            <input
                                                className="w-full p-2 border rounded-lg text-sm"
                                                value={selectedLead.urm_phone || ''}
                                                onChange={(e) => setSelectedLead({ ...selectedLead, urm_phone: e.target.value })}
                                                placeholder="e.g. 9147399719"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[10px] font-black text-slate-400 uppercase">Primary Status</label>
                                            <input
                                                className="w-full p-2 border rounded-lg text-sm"
                                                value={selectedLead.primary_status || ''}
                                                onChange={(e) => setSelectedLead({ ...selectedLead, primary_status: e.target.value })}
                                                placeholder="e.g. Offer Issued"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-slate-400 uppercase">Secondary Status</label>
                                            <input
                                                className="w-full p-2 border rounded-lg text-sm"
                                                value={selectedLead.secondary_status || ''}
                                                onChange={(e) => setSelectedLead({ ...selectedLead, secondary_status: e.target.value })}
                                                placeholder="e.g. Conditional Offer"
                                            />
                                        </div>
                                    </div>
                                </>
                            )}
                            
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase">Remarks</label>`;

content = content.replace(editModalOld, editModalNew);

// 7. Add the Pipeline Modal JSX at the bottom before final closing tags
const endTagsOld = `                </div>
            )}
        </div>
    );
};`;

const endTagsNew = `                </div>
            )}

            {/* Dynamic Pipeline Update Modal */}
            {pipelineModalState.show && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[1100] p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
                        <div className="p-6 border-b bg-slate-50 flex justify-between items-center">
                            <h3 className="font-black text-slate-800 uppercase tracking-tight">
                                Update to {pipelineModalState.status}
                            </h3>
                            <button onClick={() => setPipelineModalState({ ...pipelineModalState, show: false })}>
                                <X size={20} className="text-slate-400 hover:text-slate-600" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-sm font-bold text-slate-600 mb-4">
                                You are updating {selectedLeadIds.length} candidate(s). Please provide the following details:
                            </p>
                            
                            {pipelineModalState.status === 'University Applied' && (
                                <>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase">University Name <span className="text-red-500">*</span></label>
                                        <input
                                            className="w-full p-2 border rounded-lg text-sm outline-none focus:ring-2 ring-blue-500/20"
                                            value={pipelineModalState.universityName}
                                            onChange={(e) => setPipelineModalState({ ...pipelineModalState, universityName: e.target.value })}
                                            placeholder="e.g. Coventry University"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase">Course Name <span className="text-red-500">*</span></label>
                                        <input
                                            className="w-full p-2 border rounded-lg text-sm outline-none focus:ring-2 ring-blue-500/20"
                                            value={pipelineModalState.courseName}
                                            onChange={(e) => setPipelineModalState({ ...pipelineModalState, courseName: e.target.value })}
                                            placeholder="e.g. Nursing MSc"
                                        />
                                    </div>
                                </>
                            )}
                            
                            {['Offer Received', 'CAS / I-20 Processing', 'Visa Processing', 'Visa Approved'].includes(pipelineModalState.status) && (
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase">Upload Document (Optional)</label>
                                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-xl hover:bg-slate-50 transition-colors">
                                        <div className="space-y-1 text-center">
                                            <Upload className="mx-auto h-12 w-12 text-slate-300" />
                                            <div className="flex text-sm text-slate-600 justify-center">
                                                <label className="relative cursor-pointer rounded-md font-bold text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-blue-500">
                                                    <span>Upload a file</span>
                                                    <input 
                                                        type="file" 
                                                        className="sr-only" 
                                                        onChange={(e) => setPipelineModalState({ ...pipelineModalState, file: e.target.files[0] })}
                                                    />
                                                </label>
                                            </div>
                                            {pipelineModalState.file ? (
                                                <p className="text-xs text-slate-500 font-bold">{pipelineModalState.file.name}</p>
                                            ) : (
                                                <p className="text-xs text-slate-500">PDF, PNG, JPG up to 10MB</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase">Additional Remarks</label>
                                <textarea
                                    className="w-full p-2 border rounded-lg text-sm outline-none focus:ring-2 ring-blue-500/20 min-h-[80px] resize-none"
                                    value={pipelineModalState.remarks}
                                    onChange={(e) => setPipelineModalState({ ...pipelineModalState, remarks: e.target.value })}
                                    placeholder="Any additional notes..."
                                />
                            </div>
                        </div>
                        <div className="p-6 bg-slate-50 border-t flex gap-3">
                            <button
                                onClick={submitPipelineUpdate}
                                className="flex-1 bg-amber-600 text-white py-2.5 rounded-xl font-bold hover:bg-amber-700 transition-all shadow-sm"
                            >
                                CONFIRM UPDATE
                            </button>
                            <button
                                onClick={() => setPipelineModalState({ ...pipelineModalState, show: false })}
                                className="flex-1 bg-white border border-slate-200 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-all"
                            >
                                CANCEL
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};`;

content = content.replace(endTagsOld, endTagsNew);

fs.writeFileSync(filePath, content, 'utf8');
console.log("Domain.jsx correctly patched!");
