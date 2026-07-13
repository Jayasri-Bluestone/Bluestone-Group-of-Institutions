import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { toast } from "react-hot-toast";
import {
  Search, RefreshCcw, X, Save, Upload, Eye,
  CheckCircle, AlertCircle, FileText, Plus, Trash2,
  ChevronDown, ChevronUp, User, Phone, Mail, MapPin,
  Calendar, Briefcase, CreditCard, Heart, BookOpen,
  Building2, Shield, Loader2, BadgeCheck, FileCheck2,
  UserPlus, Edit2, History, Clock,
} from "lucide-react";
import { API_BASE_URL_PORTAL } from "../../../apiConfig";
import LoadingScreen from "../Layout/LoadingScreen";
import Pagination from "../Layout/Pagination";
import { confirmToast } from "../../../utils/toastConfirm";

// ─── DOCUMENT CHECKLIST DEFINITION ───────────────────────────────────────────
const FIXED_DOCS = [
  { key: "aadhar",           label: "Aadhar Card",                              mandatory: true,  icon: Shield,    experienceOnly: false },
  { key: "pan",              label: "PAN Card",                                 mandatory: true,  icon: CreditCard, experienceOnly: false },
  { key: "self_attestation", label: "Self Attestation",                         mandatory: true,  icon: BadgeCheck, experienceOnly: false },
  { key: "degree",           label: "Mark Sheet / Degree Certificate",          mandatory: true,  icon: BookOpen,  experienceOnly: false },
  { key: "bank_details",     label: "Bank Details (Passbook / Cheque Leaf)",    mandatory: true,  icon: Building2, experienceOnly: false },
  { key: "resume",           label: "Resume",                                   mandatory: true,  icon: FileText,  experienceOnly: false },
  { key: "offer_letter",     label: "Offer Letter",                             mandatory: false, icon: FileCheck2, experienceOnly: false },
  { key: "experience_cert",  label: "Work Experience Certificate (Prev. Company)", mandatory: false, icon: Briefcase, experienceOnly: true },
  { key: "payslip",          label: "Payslip (Previous Company)",               mandatory: false, icon: FileText,  experienceOnly: true },
];

const EMPTY_FORM = {
  employee_id: "", name: "", personal_email: "", phone: "",
  dob: "", doj: "", blood_group: "", department: "",
  designation: "", emergency_contact: "", address: "", has_experience: false,
};

// ─── FIELD INPUT HELPER ───────────────────────────────────────────────────────
const Field = ({ label, icon: Icon, children, required, className = "" }) => (
  <div className={`flex flex-col gap-1.5 ${className}`}>
    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-1">
      {Icon && <Icon size={10} />} {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

// ─── STAFF FORM / EDIT MODAL ──────────────────────────────────────────────────
const StaffModal = ({ isOpen, onClose, onSaved, editRecord = null }) => {
  const isEdit = Boolean(editRecord);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("details");
  const [form, setForm] = useState(EMPTY_FORM);

  // Doc state
  const [files, setFiles] = useState({});
  const [existingDocs, setExistingDocs] = useState({});
  const [existingOtherDocs, setExistingOtherDocs] = useState([]);
  const [otherDocsList, setOtherDocsList] = useState([]);
  const [deleteOtherDocs, setDeleteOtherDocs] = useState([]);
  const [showDocInput, setShowDocInput] = useState(false);
  const [newDocName, setNewDocName] = useState("");

  // Populate for edit
  useEffect(() => {
    if (isOpen) {
      if (editRecord) {
        setForm({
          employee_id: editRecord.employee_id || "",
          name: editRecord.name || "",
          personal_email: editRecord.personal_email || "",
          phone: editRecord.phone || "",
          dob: editRecord.dob ? editRecord.dob.split("T")[0] : "",
          doj: editRecord.doj ? editRecord.doj.split("T")[0] : "",
          blood_group: editRecord.blood_group || "",
          department: editRecord.department || "",
          designation: editRecord.designation || "",
          emergency_contact: editRecord.emergency_contact || "",
          address: editRecord.address || "",
          has_experience: Boolean(editRecord.has_experience),
        });
        setExistingDocs({
          aadhar: editRecord.aadhar_path,
          pan: editRecord.pan_path,
          self_attestation: editRecord.self_attestation_path,
          degree: editRecord.degree_path,
          bank_details: editRecord.bank_details_path,
          resume: editRecord.resume_path,
          offer_letter: editRecord.offer_letter_path,
          experience_cert: editRecord.experience_cert_path,
          payslip: editRecord.payslip_path,
        });
        let od = [];
        if (editRecord.other_doc_path) {
          try { od = JSON.parse(editRecord.other_doc_path); } catch {}
        }
        setExistingOtherDocs(od);
      } else {
        setForm(EMPTY_FORM);
        setExistingDocs({});
        setExistingOtherDocs([]);
      }
      setFiles({});
      setOtherDocsList([]);
      setDeleteOtherDocs([]);
      setShowDocInput(false);
      setNewDocName("");
      setActiveTab("details");
    }
  }, [isOpen, editRecord]);

  const inp = (name, value, type, checked) =>
    setForm(prev => ({ ...prev, [name]: type === "checkbox" ? checked : value }));

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error("Full name is required");
    if (!form.phone.trim()) return toast.error("Phone number is required");
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const payload = new FormData();
      Object.entries(form).forEach(([k, v]) => payload.append(k, v));
      Object.entries(files).forEach(([k, v]) => { if (v) payload.append(k, v); });
      if (deleteOtherDocs.length > 0) payload.append("delete_other_docs", JSON.stringify(deleteOtherDocs));

      const url = isEdit
        ? `${API_BASE_URL_PORTAL}/api/staff-records/${editRecord.id}`
        : `${API_BASE_URL_PORTAL}/api/staff-records`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}` },
        body: payload,
      });
      if (res.ok) {
        toast.success(isEdit ? "Staff record updated!" : "Staff record added!");
        onSaved();
        onClose();
      } else {
        const err = await res.json();
        toast.error(err.msg || err.error || "Failed to save");
      }
    } catch {
      toast.error("Network error while saving");
    } finally {
      setSaving(false);
    }
  };

  const requiredUploaded = FIXED_DOCS.filter(d => {
    if (d.experienceOnly && !form.has_experience) return false;
    return d.mandatory && Boolean(existingDocs[d.key]);
  }).length;
  const totalRequired = FIXED_DOCS.filter(d => {
    if (d.experienceOnly && !form.has_experience) return false;
    return d.mandatory;
  }).length;

  if (!isOpen) return null;

  const DocItem = ({ docDef }) => {
    const has = Boolean(existingDocs[docDef.key]);
    const newSel = Boolean(files[docDef.key]);
    const Icon = docDef.icon;
    if (docDef.experienceOnly && !form.has_experience) return null;
    return (
      <div className={`flex flex-col gap-2 p-3.5 rounded-xl border transition-all ${
        has ? "bg-emerald-50 border-emerald-200" :
        docDef.mandatory ? "bg-red-50/40 border-red-200 border-dashed" :
        "bg-slate-50 border-slate-200 border-dashed"}`}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Icon size={13} className={has ? "text-emerald-600" : "text-slate-400"} />
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
              {docDef.label}{docDef.mandatory && <span className="text-red-500 ml-1">*</span>}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {has ? (
              <a href={`${API_BASE_URL_PORTAL}/${existingDocs[docDef.key]}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-100 hover:bg-emerald-200 px-2 py-0.5 rounded-full">
                <Eye size={10} /> View
              </a>
            ) : (
              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">Not Uploaded</span>
            )}
            {has ? <CheckCircle size={13} className="text-emerald-500" /> : <AlertCircle size={13} className={docDef.mandatory ? "text-red-400" : "text-slate-300"} />}
          </div>
        </div>
        <div className="relative">
          <input type="file" name={docDef.key}
            onChange={e => { if (e.target.files[0]) setFiles(p => ({ ...p, [docDef.key]: e.target.files[0] })); }}
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100 cursor-pointer border border-dashed border-slate-300 rounded-lg p-1.5 bg-white"
          />
          {newSel && <CheckCircle size={13} className="absolute right-2 top-3 text-green-500" />}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[999] flex items-center justify-center backdrop-blur-sm p-3">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[95vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-violet-600 to-indigo-600 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              {isEdit ? <Edit2 size={18} className="text-white" /> : <UserPlus size={18} className="text-white" />}
            </div>
            <div>
              <h2 className="font-black text-base text-white uppercase tracking-wide">
                {isEdit ? `Edit — ${editRecord?.name}` : "Add New Staff"}
              </h2>
              <p className="text-xs text-violet-200 font-medium">
                {isEdit ? "Update personal details & documents" : "Fill in personal details & upload required documents"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isEdit && (
              <div className="hidden sm:flex items-center gap-2 bg-white/20 rounded-full px-3 py-1.5">
                <span className="text-xs text-white font-bold">Docs {requiredUploaded}/{totalRequired}</span>
                <div className="w-14 h-1.5 bg-white/30 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all"
                    style={{ width: `${totalRequired ? (requiredUploaded / totalRequired) * 100 : 0}%` }} />
                </div>
              </div>
            )}
            <button onClick={onClose} className="p-2 bg-white/20 hover:bg-white/30 rounded-full">
              <X size={18} className="text-white" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b bg-slate-50">
          {[{ id: "details", label: "Personal Details", icon: User }, { id: "documents", label: "Document Checklist", icon: Upload }]
            .map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-6 py-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                activeTab === t.id ? "border-violet-600 text-violet-600 bg-white" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
              <t.icon size={13} /> {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "details" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Employee ID */}
              <Field label="Employee ID" icon={BadgeCheck}>
                <input name="employee_id" value={form.employee_id}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none"
                  placeholder="e.g. EMP-001" />
              </Field>

              {/* Full Name */}
              <Field label="Full Name (as per Aadhar)" icon={User} required className="md:col-span-2">
                <input name="name" value={form.name}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none"
                  placeholder="Enter exactly as on Aadhar card" />
              </Field>

              {/* Personal Email */}
              <Field label="Personal Email" icon={Mail}>
                <input type="email" name="personal_email" value={form.personal_email}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none"
                  placeholder="personal@gmail.com" />
              </Field>

              {/* Phone */}
              <Field label="Phone Number" icon={Phone} required>
                <input name="phone" value={form.phone}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none"
                  placeholder="10-digit number" />
              </Field>

              {/* DOB */}
              <Field label="Date of Birth" icon={Calendar}>
                <input type="date" name="dob" value={form.dob}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none" />
              </Field>

              {/* DOJ */}
              <Field label="Date of Joining" icon={Calendar}>
                <input type="date" name="doj" value={form.doj}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none" />
              </Field>

              {/* Blood Group */}
              <Field label="Blood Group" icon={Heart}>
                <select name="blood_group" value={form.blood_group}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none">
                  <option value="">Select Blood Group</option>
                  {["A+","A-","B+","B-","O+","O-","AB+","AB-"].map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </Field>

              {/* Department */}
              <Field label="Department" icon={Building2}>
                <input name="department" value={form.department}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none"
                  placeholder="e.g. Sales, Operations, HR" />
              </Field>

              {/* Designation */}
              <Field label="Designation" icon={Briefcase}>
                <input name="designation" value={form.designation}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none"
                  placeholder="e.g. Counselor, Manager" />
              </Field>

              {/* Emergency Contact */}
              <Field label="Emergency Contact" icon={Phone}>
                <input name="emergency_contact" value={form.emergency_contact}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none"
                  placeholder="Name & Phone number" />
              </Field>

              {/* Address */}
              <Field label="Residential Address" icon={MapPin} className="md:col-span-2">
                <textarea name="address" value={form.address}
                  onChange={e => inp(e.target.name, e.target.value)}
                  className="p-3 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none min-h-[80px]"
                  placeholder="Full residential address" />
              </Field>

              {/* Has Experience */}
              <div className="md:col-span-2">
                <label className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer select-none transition-all ${form.has_experience ? "bg-amber-50 border-amber-300" : "bg-slate-50 border-slate-200"}`}>
                  <input type="checkbox" name="has_experience" checked={form.has_experience}
                    onChange={e => inp(e.target.name, null, "checkbox", e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500" />
                  <div>
                    <p className="text-sm font-bold text-slate-800">Has Prior Work Experience</p>
                    <p className="text-xs text-slate-500">Enable to show Experience Certificate & Payslip fields in Documents tab</p>
                  </div>
                  {form.has_experience && <Briefcase size={16} className="text-amber-600 ml-auto" />}
                </label>
              </div>
            </div>

          ) : (
            /* Documents tab */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-black text-sm text-slate-800 uppercase">Document Checklist</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Max 5MB per file · PDF, JPG, PNG, WEBP supported</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {FIXED_DOCS.map(doc => <DocItem key={doc.key} docDef={doc} />)}

                {/* Existing additional docs */}
                {existingOtherDocs.map((doc, idx) => (
                  <div key={`ex-${idx}`} className="flex flex-col gap-2 p-3.5 rounded-xl border bg-emerald-50 border-emerald-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText size={13} className="text-emerald-600" />
                        <span className="text-[11px] font-bold text-slate-700 uppercase">{doc.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <a href={`${API_BASE_URL_PORTAL}/${doc.path}`} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">
                          <Eye size={10} /> View
                        </a>
                        <CheckCircle size={13} className="text-emerald-500" />
                        <button onClick={() => {
                          setDeleteOtherDocs(p => [...p, doc.path]);
                          setExistingOtherDocs(p => p.filter((_, i) => i !== idx));
                        }} className="p-1 text-red-500 bg-red-50 hover:bg-red-100 rounded-lg">
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* New custom docs */}
                {otherDocsList.map((docName, idx) => (
                  <div key={`new-${idx}`} className="flex flex-col gap-2 p-3.5 rounded-xl border bg-blue-50 border-blue-200 border-dashed">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText size={13} className="text-blue-600" />
                        <span className="text-[11px] font-bold text-slate-700 uppercase">{docName}</span>
                      </div>
                      <button onClick={() => {
                        const nd = [...otherDocsList]; nd.splice(idx, 1); setOtherDocsList(nd);
                        const nf = { ...files }; delete nf[`other_doc_${docName}`]; setFiles(nf);
                      }} className="p-1 text-red-500 bg-red-50 rounded-lg"><X size={11} /></button>
                    </div>
                    <div className="relative">
                      <input type="file" name={`other_doc_${docName}`}
                        onChange={e => { if (e.target.files[0]) setFiles(p => ({ ...p, [`other_doc_${docName}`]: e.target.files[0] })); }}
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer border border-dashed border-blue-200 rounded-lg p-1.5 bg-white"
                      />
                      {files[`other_doc_${docName}`] && <CheckCircle size={13} className="absolute right-2 top-3 text-green-500" />}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add document */}
              {showDocInput ? (
                <div className="flex gap-2 p-3 bg-violet-50 border border-violet-200 rounded-xl mt-2">
                  <input type="text" value={newDocName} onChange={e => setNewDocName(e.target.value)}
                    placeholder="Document name (e.g. Passport, NOC Letter)"
                    className="flex-1 p-2.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-violet-500 outline-none"
                    autoFocus
                    onKeyDown={e => { if (e.key === "Enter" && newDocName.trim()) { setOtherDocsList(p => [...p, newDocName.trim()]); setNewDocName(""); setShowDocInput(false); }}}
                  />
                  <button onClick={() => { if (newDocName.trim()) { setOtherDocsList(p => [...p, newDocName.trim()]); setNewDocName(""); setShowDocInput(false); }}}
                    className="px-4 py-2 bg-violet-600 text-white rounded-lg text-xs font-bold hover:bg-violet-700">Add</button>
                  <button onClick={() => { setShowDocInput(false); setNewDocName(""); }}
                    className="px-3 py-2 bg-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-300"><X size={13} /></button>
                </div>
              ) : (
                <button onClick={() => setShowDocInput(true)}
                  className="w-full mt-2 p-3 border-2 border-dashed border-violet-300 text-violet-600 rounded-xl text-xs font-bold hover:bg-violet-50 transition-colors flex items-center justify-center gap-2">
                  <Plus size={13} /> Add Additional Document
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-slate-50 flex justify-between items-center">
          <p className="text-xs text-slate-400 font-semibold">Fields marked <span className="text-red-500">*</span> are required</p>
          <div className="flex gap-3">
            <button onClick={onClose} disabled={saving}
              className="px-5 py-2.5 rounded-xl font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition-colors text-sm">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving}
              className="px-6 py-2.5 rounded-xl font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-sm transition-colors flex items-center gap-2 text-sm">
              {saving ? <><Loader2 size={15} className="animate-spin" /> Saving...</> : <><Save size={15} /> {isEdit ? "Update Record" : "Add Staff"}</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── HISTORY MODAL ────────────────────────────────────────────────────────────
const HistoryModal = ({ isOpen, onClose, staffId, staffName }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && staffId) {
      const fetchHistory = async () => {
        setLoading(true);
        try {
          const token = localStorage.getItem("token");
          const res = await fetch(`${API_BASE_URL_PORTAL}/api/staff-records/${staffId}/history`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) setHistory(await res.json());
          else toast.error("Failed to load history");
        } catch {
          toast.error("Network error fetching history");
        } finally {
          setLoading(false);
        }
      };
      fetchHistory();
    }
  }, [isOpen, staffId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-[999] flex items-center justify-center backdrop-blur-sm p-3">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-700 to-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <History size={18} className="text-white" />
            </div>
            <div>
              <h2 className="font-black text-base text-white uppercase tracking-wide">
                Action History
              </h2>
              <p className="text-xs text-slate-300 font-medium">
                {staffName}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-white/20 hover:bg-white/30 rounded-full">
            <X size={18} className="text-white" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <Loader2 size={24} className="animate-spin text-slate-400" />
              <p className="text-xs font-bold text-slate-400">Loading history...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-12">
              <Clock size={32} className="text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-500">No history found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((h, i) => (
                <div key={h.id || i} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-start gap-4">
                  <div className={`mt-1 p-2 rounded-full flex-shrink-0 ${
                    h.action_type === 'CREATED' ? 'bg-emerald-100 text-emerald-600' :
                    h.action_type === 'UPDATED' ? 'bg-blue-100 text-blue-600' :
                    'bg-red-100 text-red-600'
                  }`}>
                    {h.action_type === 'CREATED' ? <UserPlus size={14} /> :
                     h.action_type === 'UPDATED' ? <Edit2 size={14} /> :
                     <Trash2 size={14} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="font-bold text-sm text-slate-800">
                        {h.action_type}
                      </h4>
                      <span className="text-[10px] font-bold text-slate-400 whitespace-nowrap bg-slate-100 px-2 py-1 rounded-md flex items-center gap-1">
                        <Clock size={10} />
                        {new Date(h.performed_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mb-2 space-y-1">
                      {h.action_details && h.action_details.split(' | ').map((detail, idx) => (
                        <div key={idx} className="flex items-start gap-1.5">
                          <span className="text-slate-400 mt-0.5">•</span>
                          <span>{detail}</span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">
                      By: <span className="text-slate-600">{h.performed_by}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
const StaffManagement = ({ user }) => {
  const [staff, setStaff]           = useState([]);
  const [loading, setLoading]       = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [itemsPerPageValue, setItemsPerPageValue] = useState(10);
  const [sortBy, setSortBy]         = useState("name");
  const [sortOrder, setSortOrder]   = useState("asc");

  const [showModal, setShowModal]   = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyRecord, setHistoryRecord] = useState(null);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/staff-records`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setStaff(await res.json());
      else toast.error("Failed to load staff records");
    } catch {
      toast.error("Connection failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStaff(); }, [fetchStaff]);

  const departments = useMemo(() => {
    const s = new Set(staff.map(s => s.department).filter(Boolean));
    return [...s].sort();
  }, [staff]);

  const filtered = useMemo(() =>
    staff.filter(s =>
      (!searchTerm ||
        (s.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.employee_id || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.phone || "").includes(searchTerm) ||
        (s.personal_email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.department || "").toLowerCase().includes(searchTerm.toLowerCase())
      ) &&
      (deptFilter === "all" || s.department === deptFilter)
    ).sort((a, b) => {
      const av = String(a[sortBy] || "").toLowerCase();
      const bv = String(b[sortBy] || "").toLowerCase();
      return sortOrder === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    }),
    [staff, searchTerm, deptFilter, sortBy, sortOrder]
  );

  const totalPages   = Math.ceil(filtered.length / itemsPerPage);
  const currentItems = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => setCurrentPage(1), [searchTerm, deptFilter]);
  useEffect(() => {
    if (itemsPerPageValue === "all") setItemsPerPage(Math.max(filtered.length, 1));
  }, [filtered.length, itemsPerPageValue]);

  const handleIPP = (val) => {
    if (val === "all") { setItemsPerPageValue("all"); setItemsPerPage(Math.max(filtered.length, 1)); setCurrentPage(1); }
    else { const n = Number(val); setItemsPerPageValue(n); setItemsPerPage(n); setCurrentPage(1); }
  };

  const handleDelete = async (id, name) => {
    const ok = await confirmToast(`Delete staff record for "${name}"?`, "Delete");
    if (!ok) return;
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/staff-records/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (res.ok) { toast.success("Staff record deleted"); fetchStaff(); }
      else toast.error("Delete failed");
    } catch { toast.error("Network error"); }
  };

  const SortTh = ({ label, sk }) => {
    const active = sortBy === sk;
    return (
      <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100 whitespace-nowrap"
        onClick={() => { setSortBy(sk); setSortOrder(active && sortOrder === "asc" ? "desc" : "asc"); }}>
        <div className="flex items-center gap-1">
          {label}
          <span className="flex flex-col">
            <ChevronUp size={8} className={active && sortOrder === "asc" ? "text-violet-600" : "text-slate-300"} />
            <ChevronDown size={8} className={active && sortOrder === "desc" ? "text-violet-600" : "text-slate-300"} />
          </span>
        </div>
      </th>
    );
  };

  // Doc completion badge
  const docBadge = (s) => {
    const docs = [s.aadhar_path, s.pan_path, s.self_attestation_path, s.degree_path, s.bank_details_path, s.resume_path];
    const uploaded = docs.filter(Boolean).length;
    const total = docs.length;
    const pct = Math.round((uploaded / total) * 100);
    const color = pct === 100 ? "text-emerald-700 bg-emerald-50 border-emerald-200" :
                  pct >= 50  ? "text-amber-700 bg-amber-50 border-amber-200" :
                               "text-red-600 bg-red-50 border-red-200";
    return (
      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black border ${color}`}>
        <div className="w-1.5 h-1.5 rounded-full bg-current" />
        {uploaded}/{total} Docs
      </div>
    );
  };

  if (loading && staff.length === 0) return <LoadingScreen message="Loading staff records..." fullPage={false} />;

  return (
    <div className="min-h-screen space-y-6">

      {/* ── HEADER ── */}
      <div className="bg-gradient-to-br from-violet-600 via-indigo-600 to-purple-700 rounded-3xl p-6 shadow-lg">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Briefcase size={20} className="text-white" />
              </div>
              <h1 className="text-xl font-black text-white uppercase tracking-wide">Staff Management</h1>
            </div>
            <p className="text-violet-200 text-sm font-medium pl-14">
              HR records — personal details, documents & staff information
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex gap-3">
              <div className="bg-white/20 rounded-xl px-4 py-3 text-center min-w-[70px]">
                <div className="text-xl font-black text-white">{staff.length}</div>
                <div className="text-[10px] text-violet-200 font-bold uppercase">Total Staff</div>
              </div>
            </div>
            <button
              onClick={() => { setEditRecord(null); setShowModal(true); }}
              className="flex items-center gap-2 bg-white text-violet-700 hover:bg-violet-50 font-black text-sm px-5 py-2.5 rounded-xl shadow-sm transition-all"
            >
              <UserPlus size={16} /> Add New Staff
            </button>
          </div>
        </div>
      </div>

      {/* ── TABLE CARD ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200">

        {/* Controls bar */}
        <div className="p-4 border-b flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Show</label>
            <select value={itemsPerPageValue}
              onChange={e => handleIPP(e.target.value === "all" ? "all" : Number(e.target.value))}
              className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-600 outline-none focus:ring-2 focus:ring-violet-500">
              {[10, 20, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
              <option value="all">All</option>
            </select>
            <span className="text-[10px] font-bold text-slate-300">|</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Total: {filtered.length}</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Department filter */}
            <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2 py-2 text-xs font-bold text-slate-600 outline-none focus:ring-2 focus:ring-violet-500">
              <option value="all">All Departments</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>

            <button onClick={fetchStaff} title="Refresh"
              className="p-2 bg-violet-50 text-violet-600 rounded-lg hover:bg-violet-100 transition-colors">
              <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
            </button>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
              <input type="text" placeholder="Search name, phone, email..."
                className="pl-9 pr-4 py-2 border rounded-lg text-xs outline-none focus:ring-2 focus:ring-violet-500 w-56"
                value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <SortTh label="Emp ID"     sk="employee_id" />
                <SortTh label="Full Name"  sk="name" />
                <SortTh label="Phone"      sk="phone" />
                <SortTh label="Personal Email" sk="personal_email" />
                <SortTh label="Date of Birth"  sk="dob" />
                <SortTh label="Date of Joining" sk="doj" />
                <SortTh label="Department" sk="department" />
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Documents</th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentItems.map(s => (
                <tr key={s.id} className="hover:bg-violet-50/20 transition-colors">
                  <td className="p-4 font-bold text-slate-600 text-xs">{s.employee_id || <span className="text-slate-300">—</span>}</td>
                  <td className="p-4">
                    <div className="font-bold text-slate-800 whitespace-nowrap">{s.name || "—"}</div>
                    {s.designation && <div className="text-[10px] text-slate-400 font-semibold mt-0.5">{s.designation}</div>}
                  </td>
                  <td className="p-4 text-xs text-slate-600 whitespace-nowrap">{s.phone || <span className="text-slate-300">—</span>}</td>
                  <td className="p-4 text-xs text-slate-600 break-all max-w-[160px]">{s.personal_email || <span className="text-slate-300">—</span>}</td>
                  <td className="p-4 text-xs text-slate-600 whitespace-nowrap">
                    {s.dob ? new Date(s.dob).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="p-4 text-xs text-slate-600 whitespace-nowrap">
                    {s.doj ? new Date(s.doj).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="p-4">
                    {s.department
                      ? <span className="text-[10px] font-bold px-2 py-1 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-100">{s.department}</span>
                      : <span className="text-slate-300 text-xs">—</span>}
                  </td>
                  <td className="p-4">{docBadge(s)}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => { setHistoryRecord(s); setShowHistoryModal(true); }}
                        title="View History"
                        className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors">
                        <History size={13} />
                      </button>
                      <button
                        onClick={() => { setEditRecord(s); setShowModal(true); }}
                        title="Edit / View Records"
                        className="flex items-center gap-1 px-1.5 py-1.5 bg-violet-100 hover:bg-violet-700 text-blue-600 text-[10px] font-black rounded-lg transition-all">
                        <Edit2 size={11} />
                      </button>
                      <button
                        onClick={() => handleDelete(s.id, s.name)}
                        title="Delete"
                        className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {currentItems.length === 0 && (
            <div className="p-20 text-center">
              <Briefcase size={40} className="text-slate-200 mx-auto mb-3" />
              <p className="text-slate-400 font-bold">No staff records found</p>
              <p className="text-slate-300 text-xs mt-1">Click "Add New Staff" to create the first record</p>
            </div>
          )}
        </div>

        <Pagination
          stats={{ currentPage, totalPages: totalPages || 1 }}
          onPageChange={setCurrentPage}
          pageSize={itemsPerPage}
          pageSizeValue={itemsPerPageValue}
          onPageSizeChange={handleIPP}
          pageSizeOptions={[10, 20, 50, 100, "all"]}
        />
      </div>

      {/* Modal */}
      <StaffModal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditRecord(null); }}
        onSaved={fetchStaff}
        editRecord={editRecord}
      />
      
      <HistoryModal
        isOpen={showHistoryModal}
        onClose={() => { setShowHistoryModal(false); setHistoryRecord(null); }}
        staffId={historyRecord?.id}
        staffName={historyRecord?.name}
      />
    </div>
  );
};

export default StaffManagement;
