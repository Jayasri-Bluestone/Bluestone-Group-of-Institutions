import React, { useState, useEffect } from "react";
import { X, Save, FileText, Upload, CheckCircle, AlertCircle, Eye, Download } from "lucide-react";
import { toast } from "react-hot-toast";
import { API_BASE_URL_PORTAL } from "../../../apiConfig";

const StaffPersonalDetailsModal = ({ isOpen, onClose, staffId, staffName }) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    aadhar_name: "",
    personal_email: "",
    phone: "",
    dob: "",
    doj: "",
    address: "",
    has_experience: false,
  });

  const [files, setFiles] = useState({
    resume: null,
    aadhar: null,
    pan: null,
    degree: null,
    experience_cert: null,
  });

  const [existingDocs, setExistingDocs] = useState({});
  const [otherDocsList, setOtherDocsList] = useState([]);
  const [existingOtherDocs, setExistingOtherDocs] = useState([]);
  const [deleteOtherDocs, setDeleteOtherDocs] = useState([]);
  const [showDocInput, setShowDocInput] = useState(false);
  const [newDocName, setNewDocName] = useState("");
  const [isEditing, setIsEditing] = useState(true);

  useEffect(() => {
    if (isOpen && staffId) {
      fetchDetails();
    }
  }, [isOpen, staffId]);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/staff/${staffId}/personal-details`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setFormData({
            aadhar_name: data.aadhar_name || "",
            personal_email: data.personal_email || "",
            phone: data.phone || "",
            dob: data.dob ? data.dob.split("T")[0] : "",
            doj: data.doj ? data.doj.split("T")[0] : "",
            address: data.address || "",
            has_experience: Boolean(data.has_experience),
          });
          setExistingDocs({
            resume: data.resume_path,
            aadhar: data.aadhar_path,
            pan: data.pan_path,
            degree: data.degree_path,
            experience_cert: data.experience_path,
          });
          let parsedOtherDocs = [];
          if (data.other_doc_path) {
            try { parsedOtherDocs = JSON.parse(data.other_doc_path); } catch (e) {}
          }
          setExistingOtherDocs(parsedOtherDocs);
          setOtherDocsList([]);
          setDeleteOtherDocs([]);
          setIsEditing(false); // Default to view mode if details exist
        } else {
            // Reset if no details exist
            setFormData({
                aadhar_name: "",
                personal_email: "",
                phone: "",
                dob: "",
                doj: "",
                address: "",
                has_experience: false,
              });
              setExistingDocs({});
              setExistingOtherDocs([]);
              setOtherDocsList([]);
              setDeleteOtherDocs([]);
              setIsEditing(true); // Default to edit mode if no details exist
        }
      } else {
        toast.error("Failed to fetch personal details");
      }
    } catch (err) {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleFileChange = (e) => {
    const { name, files: fileList } = e.target;
    if (fileList.length > 0) {
      setFiles((prev) => ({ ...prev, [name]: fileList[0] }));
    }
  };

  const handleSave = async () => {
    // Validation
    const errors = [];
    if (!formData.aadhar_name) errors.push("Name as per Aadhar is required");
    if (!formData.personal_email) errors.push("Personal Email is required");
    if (!formData.phone) errors.push("Phone number is required");
    if (!formData.dob) errors.push("Date of Birth is required");
    if (!formData.doj) errors.push("Date of Joining is required");
    if (!formData.address) errors.push("Address is required");

    // File validation for new records
    if (!existingDocs.resume && !files.resume) errors.push("Resume is mandatory");
    if (!existingDocs.aadhar && !files.aadhar) errors.push("Aadhar Card is mandatory");
    if (!existingDocs.pan && !files.pan) errors.push("PAN Card is mandatory");
    if (!existingDocs.degree && !files.degree) errors.push("Degree Certificate is mandatory");
    
    if (formData.has_experience && !existingDocs.experience_cert && !files.experience_cert) {
      errors.push("Experience Certificate is mandatory if 'Has Experience' is YES");
    }

    if (errors.length > 0) {
      errors.forEach((err) => toast.error(err));
      return;
    }

    setSaving(true);
    const formPayload = new FormData();
    Object.keys(formData).forEach((key) => formPayload.append(key, formData[key]));
    Object.keys(files).forEach((key) => {
      if (files[key]) formPayload.append(key, files[key]);
    });
    if (deleteOtherDocs.length > 0) {
      formPayload.append('delete_other_docs', JSON.stringify(deleteOtherDocs));
    }

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/staff/${staffId}/personal-details`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formPayload,
      });

      if (res.ok) {
        toast.success("Personal details saved successfully!");
        onClose();
      } else {
        const errData = await res.json();
        toast.error(errData.msg || errData.error || "Failed to save details");
      }
    } catch (err) {
      toast.error("Network error while saving details");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const renderFileInput = (label, name, isMandatory, condition = true) => {
    if (!condition) return null;
    const hasExisting = Boolean(existingDocs[name]);
    const isNewFileSelected = Boolean(files[name]);
    
    return (
      <div className="flex flex-col gap-1.5 p-3 bg-slate-50 border border-slate-200 rounded-xl">
        <label className="text-[11px] font-bold uppercase text-slate-500 flex justify-between">
          <span>{label} {isMandatory && <span className="text-red-500">*</span>}</span>
          {hasExisting && (
            <a 
              href={`${API_BASE_URL_PORTAL}/${existingDocs[name]}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              <Eye size={12} /> View Uploaded
            </a>
          )}
        </label>
        {isEditing && (
          <div className="relative mt-1">
            <input
              type="file"
              name={name}
              onChange={handleFileChange}
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer border border-dashed border-slate-300 rounded-lg p-2 bg-white"
            />
            {isNewFileSelected && <CheckCircle size={16} className="absolute right-3 top-3 text-green-500" />}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[999] flex items-center justify-center backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
              <FileText size={20} />
            </div>
            <div>
              <h2 className="font-black text-lg text-slate-800 uppercase">Personal Details</h2>
              <p className="text-xs text-slate-500 font-medium">For {staffName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-slate-200 hover:bg-slate-300 rounded-full transition-colors">
            <X size={18} className="text-slate-600" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 bg-white">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-48 space-y-4">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 font-bold text-sm">Loading details...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Form Fields Column */}
              <div className="space-y-4">
                <h3 className="font-bold text-sm text-slate-800 border-b pb-2">Information</h3>
                
                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5 col-span-2">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Name as per Aadhar <span className="text-red-500">*</span></label>
                    <input
                        className="p-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-50 disabled:text-slate-600 disabled:border-transparent disabled:font-semibold"
                        placeholder="Enter exactly as on Aadhar"
                        name="aadhar_name"
                        value={formData.aadhar_name}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                    />
                    </div>
    
                    <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Personal Email <span className="text-red-500">*</span></label>
                    <input
                        type="email"
                        className="p-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-50 disabled:text-slate-600 disabled:border-transparent disabled:font-semibold"
                        placeholder="example@gmail.com"
                        name="personal_email"
                        value={formData.personal_email}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                    />
                    </div>
    
                    <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Phone <span className="text-red-500">*</span></label>
                    <input
                        className="p-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-50 disabled:text-slate-600 disabled:border-transparent disabled:font-semibold"
                        placeholder="10-digit number"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                    />
                    </div>
    
                    <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Date of Birth <span className="text-red-500">*</span></label>
                    <input
                        type="date"
                        className="p-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-50 disabled:text-slate-600 disabled:border-transparent disabled:font-semibold"
                        name="dob"
                        value={formData.dob}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                    />
                    </div>
    
                    <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Date of Joining <span className="text-red-500">*</span></label>
                    <input
                        type="date"
                        className="p-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-50 disabled:text-slate-600 disabled:border-transparent disabled:font-semibold"
                        name="doj"
                        value={formData.doj}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                    />
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Address <span className="text-red-500">*</span></label>
                  <textarea
                    className="p-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none min-h-[80px] disabled:bg-slate-50 disabled:text-slate-600 disabled:border-transparent disabled:font-semibold"
                    placeholder="Full residential address"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                  />
                </div>

                <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <input
                    type="checkbox"
                    id="has_experience"
                    name="has_experience"
                    checked={formData.has_experience}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 disabled:opacity-60"
                  />
                  <label htmlFor="has_experience" className={`text-sm font-bold text-slate-700 ${!isEditing ? 'cursor-default opacity-80' : 'cursor-pointer'}`}>
                    Candidate has prior work experience
                  </label>
                </div>
              </div>

              {/* Documents Column */}
              <div className="space-y-4">
                <h3 className="font-bold text-sm text-slate-800 border-b pb-2 flex items-center gap-2">
                    <Upload size={16} /> Attachments 
                    <span className="text-[10px] font-normal text-slate-400">(Max 1MB each)</span>
                </h3>
                
                <div className="space-y-3">
                  {renderFileInput("Resume", "resume", true)}
                  {renderFileInput("Aadhar Card", "aadhar", true)}
                  {renderFileInput("PAN Card", "pan", true)}
                  {renderFileInput("Degree/Marksheet", "degree", true)}
                  {renderFileInput("Experience Certificate", "experience_cert", true, formData.has_experience)}
                  
                  {/* Dynamic Other Documents */}
                  {existingOtherDocs.map((doc, idx) => (
                    <div key={`existing-${idx}`} className="flex flex-col gap-1.5 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <label className="text-[11px] font-bold uppercase text-slate-500 flex justify-between">
                        <span>{doc.name}</span>
                        <div className="flex gap-2 items-center">
                          <a 
                            href={`${API_BASE_URL_PORTAL}/${doc.path}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 flex items-center gap-1"
                          >
                            <Eye size={12} /> View
                          </a>
                          {isEditing && (
                            <button
                              onClick={() => {
                                setDeleteOtherDocs([...deleteOtherDocs, doc.path]);
                                setExistingOtherDocs(existingOtherDocs.filter((_, i) => i !== idx));
                              }}
                              className="text-red-500 hover:text-red-700 bg-red-50 p-1 rounded"
                              title="Remove Document"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      </label>
                    </div>
                  ))}

                  {isEditing && (
                    <>
                      {otherDocsList.map((docName, idx) => (
                        <div key={`new-${idx}`} className="relative group">
                          {renderFileInput(docName, `other_doc_${docName}`, false)}
                          <button
                            onClick={() => {
                              const newDocs = [...otherDocsList];
                              newDocs.splice(idx, 1);
                              setOtherDocsList(newDocs);
                              const newFiles = { ...files };
                              delete newFiles[`other_doc_${docName}`];
                              setFiles(newFiles);
                            }}
                            className="absolute right-10 top-3 text-red-500 hover:text-red-700 hidden group-hover:block bg-red-50 p-0.5 rounded"
                            title="Remove Document"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}

                      {showDocInput ? (
                        <div className="flex gap-2 p-2 bg-blue-50 border border-blue-100 rounded-xl">
                          <input
                            type="text"
                            value={newDocName}
                            onChange={(e) => setNewDocName(e.target.value)}
                            placeholder="Document name (e.g., Passport)"
                            className="flex-1 p-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (newDocName && newDocName.trim()) {
                                  setOtherDocsList([...otherDocsList, newDocName.trim()]);
                                  setNewDocName("");
                                  setShowDocInput(false);
                                }
                              }
                            }}
                          />
                          <button
                            onClick={() => {
                              if (newDocName && newDocName.trim()) {
                                setOtherDocsList([...otherDocsList, newDocName.trim()]);
                                setNewDocName("");
                                setShowDocInput(false);
                              }
                            }}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-colors"
                          >
                            Add
                          </button>
                          <button
                            onClick={() => {
                              setShowDocInput(false);
                              setNewDocName("");
                            }}
                            className="px-3 py-2 bg-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-300 transition-colors flex items-center justify-center"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setShowDocInput(true)}
                          className="w-full p-2 border-2 border-dashed border-blue-200 text-blue-600 rounded-xl text-xs font-bold hover:bg-blue-50 transition-colors flex items-center justify-center gap-2"
                        >
                          + Add Document
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-slate-50 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
            disabled={saving}
          >
            {isEditing ? "Cancel" : "Close"}
          </button>
          
          {isEditing ? (
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="px-6 py-2.5 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-colors flex items-center gap-2"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save size={18} /> Save Details
                </>
              )}
            </button>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="px-6 py-2.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-colors flex items-center gap-2"
            >
              Edit Details
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default StaffPersonalDetailsModal;
