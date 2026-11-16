import React, { useState, useEffect, useMemo } from "react";
import {
  Globe, Search, ChevronRight, Folder, FileText, Download,
  ChevronLeft, Plus, Trash2, Loader2, X, Upload, Eye, Edit
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { API_BASE_URL_PORTAL } from "../../../apiConfig";
import { confirmToast } from "../../../utils/toastConfirm";

const CountryDetails = ({ user }) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [countrySearchTerm, setCountrySearchTerm] = useState("");
  const [categorySearchTerm, setCategorySearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Selection states
  const [selectedCountryCode, setSelectedCountryCode] = useState("");
  const [selectedCategoryCode, setSelectedCategoryCode] = useState("");

  // Dynamic database states loaded from Backend APIs
  const [countries, setCountries] = useState([]);
  const [categories, setCategories] = useState([]);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  // Modals visibility states
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isAddCountryOpen, setIsAddCountryOpen] = useState(false);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);

  // Modal forms states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [countryFormData, setCountryFormData] = useState({ name: "", code: "", flag: "🌐" });
  const [categoryFormData, setCategoryFormData] = useState({ name: "" });

  // Edit modals visibility states
  const [isEditCountryOpen, setIsEditCountryOpen] = useState(false);
  const [editingCountry, setEditingCountry] = useState(null);
  const [editCountryFormData, setEditCountryFormData] = useState({ name: "", code: "", flag: "🌐" });

  const [isEditCategoryOpen, setIsEditCategoryOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editCategoryFormData, setEditCategoryFormData] = useState({ name: "" });

  const [isEditDocOpen, setIsEditDocOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [editDocFormData, setEditDocFormData] = useState({ file_name: "", newFile: null });

  // Pagination & Selection states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const [selectedDocIds, setSelectedDocIds] = useState([]);

  // Verify Super Admin privileges
  const isSuperAdmin = useMemo(() => {
    if (!user) return false;
    const role = String(user.role || "").trim();
    const tier = String(user.tier || "").trim();
    return tier === "SUPER_ADMIN" || ["Main Admin", "MD", "GM", "Super Admin"].includes(role);
  }, [user]);

  // Determine if active user has copy/download privileges
  const canDownload = useMemo(() => {
    if (isSuperAdmin) return true;
    return Number(user?.can_export_copy) === 1;
  }, [user, isSuperAdmin]);

  // Load all lists from database
  const loadCategories = async (countryCode) => {
    if (!countryCode) { setCategories([]); return; }
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-categories?country_code=${countryCode}`, { headers });
      if (res.ok) {
        const categoriesData = await res.json();
        setCategories(categoriesData || []);
        if (categoriesData?.length > 0) {
          const exists = categoriesData.some(cat => cat.code === selectedCategoryCode);
          if (!exists) setSelectedCategoryCode(categoriesData[0].code);
        } else {
          setSelectedCategoryCode("");
        }
      }
    } catch (err) { console.error("Failed to load categories:", err); }
  };

  const loadDatabase = async () => {
    setIsLoading(true);
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      const [countriesRes, filesRes] = await Promise.all([
        fetch(`${API_BASE_URL_PORTAL}/api/learning-countries`, { headers }),
        fetch(`${API_BASE_URL_PORTAL}/api/learning-resources`, { headers })
      ]);
      if (countriesRes.ok) {
        const countriesData = await countriesRes.json();
        setCountries(countriesData || []);
        if (countriesData?.length > 0 && !selectedCountryCode) {
          setSelectedCountryCode(countriesData[0].code);
        }
      }
      if (filesRes.ok) setUploadedFiles(await filesRes.json() || []);
    } catch (err) { console.error("Failed to load learning resources database:", err); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { loadDatabase(); }, []);
  useEffect(() => { loadCategories(selectedCountryCode); }, [selectedCountryCode]);

  // Filter files matching current dynamic columns
  const activeFiles = useMemo(() =>
    uploadedFiles.filter(f => f.country_id === selectedCountryCode && f.category_id === selectedCategoryCode),
    [uploadedFiles, selectedCountryCode, selectedCategoryCode]
  );

  const filteredFiles = useMemo(() => {
    if (!searchTerm.trim()) return activeFiles;
    return activeFiles.filter(file => file.file_name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [activeFiles, searchTerm]);

  const filteredCountries = useMemo(() => {
    if (!countrySearchTerm.trim()) return countries;
    return countries.filter(c =>
      c.name.toLowerCase().includes(countrySearchTerm.toLowerCase()) ||
      c.code.toLowerCase().includes(countrySearchTerm.toLowerCase())
    );
  }, [countries, countrySearchTerm]);

  const filteredCategories = useMemo(() => {
    if (!categorySearchTerm.trim()) return categories;
    return categories.filter(cat =>
      cat.name.toLowerCase().includes(categorySearchTerm.toLowerCase()) ||
      cat.code.toLowerCase().includes(categorySearchTerm.toLowerCase())
    );
  }, [categories, categorySearchTerm]);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedDocIds([]);
  }, [selectedCountryCode, selectedCategoryCode, searchTerm, pageSize]);

  const paginatedFiles = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredFiles.slice(startIndex, startIndex + pageSize);
  }, [filteredFiles, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredFiles.length / pageSize);

  // Download trigger
  const handleDownload = (file) => {
    if (!canDownload) { toast.error("You do not have permission to download learning resources."); return; }
    window.open(`${API_BASE_URL_PORTAL}/${file.file_path}`, "_blank");
    toast.success(`Downloading ${file.file_name}...`);
  };

  // View trigger
  const handleView = (file) => {
    const absoluteUrl = `${API_BASE_URL_PORTAL}/${file.file_path}`;
    const ext = String(file.file_path || "").split(".").pop().toLowerCase();
    let viewUrl = absoluteUrl;
    if (ext === "pdf") viewUrl = `${absoluteUrl}#toolbar=0&navpanes=0&scrollbar=0`;
    else if (["doc", "docx", "ppt", "pptx", "xls", "xlsx"].includes(ext))
      viewUrl = `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(absoluteUrl)}`;
    window.open(viewUrl, "_blank");
    toast.success(`Opening ${file.file_name} for viewing in a new tab...`);
  };

  // Add Country
  const handleAddCountry = async (e) => {
    e.preventDefault();
    if (!countryFormData.name.trim() || !countryFormData.code.trim()) { toast.error("Please fill in all country fields."); return; }
    setIsSubmitting(true);
    const tid = toast.loading("Adding destination country...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-countries`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify(countryFormData)
      });
      if (res.ok) {
        toast.success("Country added dynamically!", { id: tid });
        setIsAddCountryOpen(false);
        setSelectedCountryCode(String(countryFormData.code).trim().toLowerCase().replace(/\s+/g, "-"));
        setCountryFormData({ name: "", code: "", flag: "🌐" });
        loadDatabase();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || "Failed to add country", { id: tid });
      }
    } catch { toast.error("Network error. Failed to add country.", { id: tid }); }
    finally { setIsSubmitting(false); }
  };

  // Delete Country
  const handleDeleteCountry = async (e, country) => {
    e.stopPropagation();
    const confirmed = await confirmToast(`Are you sure you want to delete ${country.name}? This will hide all documents inside it.`, "Delete");
    if (!confirmed) return;
    const tid = toast.loading("Deleting country...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-countries/${country.id}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("Country deleted successfully!", { id: tid });
        if (selectedCountryCode === country.code) setSelectedCountryCode("");
        loadDatabase();
      } else toast.error("Failed to delete country", { id: tid });
    } catch { toast.error("Network error, deletion failed", { id: tid }); }
  };

  // Add Category
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!categoryFormData.name.trim()) { toast.error("Please enter a category name"); return; }
    if (!selectedCountryCode) { toast.error("Please select a destination country first."); return; }
    setIsSubmitting(true);
    const tid = toast.loading("Adding folder category...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify({ name: categoryFormData.name, country_code: selectedCountryCode })
      });
      if (res.ok) {
        toast.success("Category folder created dynamically!", { id: tid });
        setIsAddCategoryOpen(false);
        setSelectedCategoryCode(String(categoryFormData.name).trim().toLowerCase().replace(/\s+/g, "-"));
        setCategoryFormData({ name: "" });
        loadCategories(selectedCountryCode);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || "Failed to add category", { id: tid });
      }
    } catch { toast.error("Network error. Failed to add category.", { id: tid }); }
    finally { setIsSubmitting(false); }
  };

  // Delete Category
  const handleDeleteCategory = async (e, category) => {
    e.stopPropagation();
    const confirmed = await confirmToast(`Are you sure you want to delete "${category.name}" folder?`, "Delete");
    if (!confirmed) return;
    const tid = toast.loading("Deleting folder...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-categories/${category.id}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("Folder category deleted successfully!", { id: tid });
        if (selectedCategoryCode === category.code) setSelectedCategoryCode("");
        loadCategories(selectedCountryCode);
      } else toast.error("Failed to delete category", { id: tid });
    } catch { toast.error("Network error, deletion failed", { id: tid }); }
  };

  // Upload Document Submit
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0) { toast.error("Please select at least one file to upload"); return; }
    if (selectedFiles.some(item => !item.title.trim())) { toast.error("Please ensure all files have a valid title"); return; }
    setIsSubmitting(true);
    const form = new FormData();
    form.append("country_id", selectedCountryCode);
    form.append("category_id", selectedCategoryCode);
    selectedFiles.forEach(item => form.append("files", item.file));
    form.append("titles", JSON.stringify(selectedFiles.map(f => f.title.trim())));
    const tid = toast.loading(selectedFiles.length === 1 ? "Uploading 1 learning resource..." : `Uploading ${selectedFiles.length} learning resources...`);
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-resources/upload`, {
        method: "POST", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }, body: form
      });
      if (res.ok) {
        toast.success(selectedFiles.length === 1 ? "Document uploaded successfully!" : `${selectedFiles.length} documents uploaded successfully!`, { id: tid });
        setIsUploadModalOpen(false); setSelectedFiles([]); loadDatabase();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || errData.error || "Upload failed.", { id: tid });
      }
    } catch { toast.error("Network error. Upload failed.", { id: tid }); }
    finally { setIsSubmitting(false); }
  };

  // Delete Document
  const handleDeleteDocument = async (file) => {
    const confirmed = await confirmToast(`Are you sure you want to delete "${file.file_name}"?`, "Delete");
    if (!confirmed) return;
    const tid = toast.loading("Deleting document...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-resources/${file.id}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) { toast.success("Document deleted successfully!", { id: tid }); loadDatabase(); }
      else toast.error("Failed to delete document", { id: tid });
    } catch { toast.error("Network error, deletion failed", { id: tid }); }
  };

  // Bulk Delete Documents
  const handleBulkDelete = async () => {
    const count = selectedDocIds.length;
    if (count === 0) return;
    const confirmed = await confirmToast(`Are you sure you want to delete the ${count} selected documents?`, "Delete");
    if (!confirmed) return;
    const tid = toast.loading(`Deleting ${count} documents...`);
    try {
      let deletedCount = 0;
      for (const id of selectedDocIds) {
        try {
          const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-resources/${id}`, {
            method: "DELETE", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
          });
          if (res.ok) deletedCount++;
        } catch { /* continue */ }
      }
      if (deletedCount > 0) toast.success(`Successfully deleted ${deletedCount} documents!`, { id: tid });
      else toast.error("Failed to delete selected documents", { id: tid });
      setSelectedDocIds([]);
      loadDatabase();
    } catch { toast.error("Network error during bulk deletion", { id: tid }); }
  };

  // Edit Country
  const handleEditCountryClick = (e, country) => {
    e.stopPropagation();
    setEditingCountry(country);
    setEditCountryFormData({ name: country.name, code: country.code, flag: country.flag || "🌐" });
    setIsEditCountryOpen(true);
  };

  const handleEditCountrySubmit = async (e) => {
    e.preventDefault();
    if (!editCountryFormData.name.trim() || !editCountryFormData.code.trim()) { toast.error("Please fill in all country fields."); return; }
    setIsSubmitting(true);
    const tid = toast.loading("Updating country...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-countries/${editingCountry.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify(editCountryFormData)
      });
      if (res.ok) {
        toast.success("Country updated successfully!", { id: tid });
        setIsEditCountryOpen(false);
        const codeNormalized = String(editCountryFormData.code).trim().toLowerCase().replace(/\s+/g, "-");
        if (selectedCountryCode === editingCountry.code) setSelectedCountryCode(codeNormalized);
        setEditingCountry(null);
        loadDatabase();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || "Failed to update country", { id: tid });
      }
    } catch { toast.error("Network error. Failed to update country.", { id: tid }); }
    finally { setIsSubmitting(false); }
  };

  // Edit Category
  const handleEditCategoryClick = (e, cat) => {
    e.stopPropagation();
    setEditingCategory(cat);
    setEditCategoryFormData({ name: cat.name });
    setIsEditCategoryOpen(true);
  };

  const handleEditCategorySubmit = async (e) => {
    e.preventDefault();
    if (!editCategoryFormData.name.trim()) { toast.error("Please enter a category name"); return; }
    setIsSubmitting(true);
    const tid = toast.loading("Updating category folder...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-categories/${editingCategory.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify({ name: editCategoryFormData.name })
      });
      if (res.ok) {
        toast.success("Category folder updated successfully!", { id: tid });
        setIsEditCategoryOpen(false);
        const codeNormalized = String(editCategoryFormData.name).trim().toLowerCase().replace(/\s+/g, "-");
        if (selectedCategoryCode === editingCategory.code) setSelectedCategoryCode(codeNormalized);
        setEditingCategory(null);
        loadCategories(selectedCountryCode);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || "Failed to update category", { id: tid });
      }
    } catch { toast.error("Network error. Failed to update category.", { id: tid }); }
    finally { setIsSubmitting(false); }
  };

  // Edit Document
  const handleEditDocClick = (file) => {
    setEditingDoc(file);
    setEditDocFormData({ file_name: file.file_name, newFile: null });
    setIsEditDocOpen(true);
  };

  const handleEditDocSubmit = async (e) => {
    e.preventDefault();
    if (!editDocFormData.file_name.trim()) { toast.error("Please enter a document title"); return; }
    setIsSubmitting(true);
    const form = new FormData();
    form.append("file_name", editDocFormData.file_name.trim());
    if (editDocFormData.newFile) form.append("file", editDocFormData.newFile);
    const tid = toast.loading("Updating learning resource...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-resources/${editingDoc.id}`, {
        method: "PUT", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }, body: form
      });
      if (res.ok) {
        toast.success("Document updated successfully!", { id: tid });
        setIsEditDocOpen(false); setEditingDoc(null); loadDatabase();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || errData.error || "Failed to update document", { id: tid });
      }
    } catch { toast.error("Network error. Failed to update document.", { id: tid }); }
    finally { setIsSubmitting(false); }
  };

  // Toggle country is_active
  const handleToggleCountry = async (e, country) => {
    e.stopPropagation();
    const newActiveState = country.is_active === 1 ? 0 : 1;
    setCountries(prev => prev.map(c => c.id === country.id ? { ...c, is_active: newActiveState } : c));
    const tid = toast.loading(`${newActiveState === 1 ? "Activating" : "Deactivating"} ${country.name}...`);
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-countries/${country.id}/toggle`, {
        method: "PATCH", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(data.is_active === 1 ? `${country.name} is now visible to all users.` : `${country.name} is now hidden from non-admins.`, { id: tid });
      } else {
        setCountries(prev => prev.map(c => c.id === country.id ? { ...c, is_active: country.is_active } : c));
        toast.error("Failed to toggle country visibility.", { id: tid });
      }
    } catch {
      setCountries(prev => prev.map(c => c.id === country.id ? { ...c, is_active: country.is_active } : c));
      toast.error("Network error. Failed to toggle.", { id: tid });
    }
  };

  const selectedCountryName = countries.find(c => c.code === selectedCountryCode)?.name || "";
  const selectedCategoryName = categories.find(c => c.code === selectedCategoryCode)?.name || "";

  /* ─────────────────────────────────────────── */
  /* Helpers                                     */
  /* ─────────────────────────────────────────── */
  const getExtStyle = (filePath) => {
    const ext = String(filePath || "").split(".").pop().toLowerCase();
    const map = {
      pdf:  { bg: "bg-red-50",     text: "text-red-500",     border: "border-red-100"     },
      doc:  { bg: "bg-blue-50",    text: "text-blue-600",    border: "border-blue-100"    },
      docx: { bg: "bg-blue-50",    text: "text-blue-600",    border: "border-blue-100"    },
      ppt:  { bg: "bg-orange-50",  text: "text-orange-500",  border: "border-orange-100"  },
      pptx: { bg: "bg-orange-50",  text: "text-orange-500",  border: "border-orange-100"  },
      xls:  { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-100" },
      xlsx: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-100" },
      csv:  { bg: "bg-teal-50",    text: "text-teal-600",    border: "border-teal-100"    },
    };
    return { ext, style: map[ext] || { bg: "bg-[#0c53b7]/5", text: "text-[#0c53b7]", border: "border-[#0c53b7]/10" } };
  };

  /* ─────────────────────────────────────────── */
  /* Render                                      */
  /* ─────────────────────────────────────────── */
  return (
    <div className="flex flex-col h-full" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        .cd-scroll::-webkit-scrollbar { width: 4px; height: 4px; }
        .cd-scroll::-webkit-scrollbar-track { background: transparent; }
        .cd-scroll::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 99px; }
        .cd-scroll::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
        /* Toggle switch */
        .cd-toggle { position:relative; display:inline-flex; align-items:center; width:32px; height:17px; border-radius:99px; transition:background .2s; flex-shrink:0; cursor:pointer; }
        .cd-toggle.is-on  { background:#10b981; }
        .cd-toggle.is-off { background:#cbd5e1; }
        .cd-toggle.on-active  { background:rgba(255,255,255,.35); }
        .cd-toggle.off-active { background:rgba(255,255,255,.2); }
        .cd-knob { position:absolute; top:1.5px; width:14px; height:14px; border-radius:50%; background:#fff; box-shadow:0 1px 3px rgba(0,0,0,.2); transition:left .18s cubic-bezier(.4,0,.2,1); }
        .cd-knob.is-on  { left:16px; }
        .cd-knob.is-off { left:1.5px; }
        /* Doc card */
        .doc-card { transition: box-shadow .15s, border-color .15s, transform .15s; }
        .doc-card:hover { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(12,83,183,.10); border-color: #bfdbfe !important; }
        /* Sidebar pill */
        .cd-pill { transition: background .12s, color .12s; }
        /* Fade-up */
        .cd-fade { animation: cdFade .2s ease; }
        @keyframes cdFade { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }
        /* Modal overlay */
        .cd-overlay { animation: cdOverlay .15s ease; }
        @keyframes cdOverlay { from { opacity:0; } to { opacity:1; } }
        .cd-modal { animation: cdModal .18s cubic-bezier(.4,0,.2,1); }
        @keyframes cdModal { from { opacity:0; transform:scale(.96) translateY(10px); } to { opacity:1; transform:scale(1) translateY(0); } }
      `}</style>

      {/* ── HEADER ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <nav className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-0.5">
            <span className="cursor-pointer hover:text-[#0c53b7] transition-colors" onClick={() => navigate("/portal/dashboard")}>Dashboard</span>
            <ChevronRight size={9} className="text-slate-300" />
            <span className="text-slate-600 font-black">Learning Resources</span>
          </nav>
          <h1 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#0c53b7] flex items-center justify-center shrink-0">
              <Globe size={14} className="text-white" />
            </span>
            Learning Resources
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {/* Active path breadcrumb pill */}
          {(selectedCountryName || selectedCategoryName) && (
            <div className="hidden sm:flex items-center gap-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-bold uppercase tracking-wider">
              {selectedCountryName && <span className="text-[#0c53b7]">{selectedCountryName}</span>}
              {selectedCountryName && selectedCategoryName && <ChevronRight size={9} className="text-slate-300" />}
              {selectedCategoryName && <span className="text-amber-600">{selectedCategoryName}</span>}
            </div>
          )}

          {isSuperAdmin && selectedCountryCode && selectedCategoryCode && (
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#0c53b7] hover:bg-[#093f8c] text-white rounded-xl text-[11px] font-black uppercase tracking-wider shadow-md shadow-[#0c53b7]/20 transition-all"
            >
              <Upload size={12} /> Upload Doc
            </button>
          )}
        </div>
      </div>

      {/* ── THREE-COLUMN EXPLORER ───────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex-1" style={{ minHeight: 580 }}>

        {/* ═══ COL 1: COUNTRIES (3/12) ═══ */}
        <div className="lg:col-span-3 border-r border-slate-100 flex flex-col bg-gradient-to-b from-slate-50/60 to-white">
          {/* Header */}
          <div className="px-4 pt-4 pb-3 border-b border-slate-100 shrink-0">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-[#0c53b7]/10 flex items-center justify-center">
                  <Globe size={11} className="text-[#0c53b7]" />
                </div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Countries</span>
                <span className="text-[9px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-full leading-none">{filteredCountries.length}</span>
              </div>
              {isSuperAdmin && (
                <button
                  onClick={() => setIsAddCountryOpen(true)}
                  className="flex items-center gap-1 text-[10px] font-black text-[#0c53b7] hover:text-white hover:bg-[#0c53b7] border border-[#0c53b7]/25 hover:border-[#0c53b7] px-2 py-1 rounded-lg transition-all"
                >
                  <Plus size={10} /> Add
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="text" placeholder="Search country…"
                className="w-full pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg text-[11px] font-medium outline-none focus:ring-2 focus:ring-[#0c53b7]/20 focus:border-[#0c53b7] transition-all bg-white placeholder-slate-400"
                value={countrySearchTerm}
                onChange={(e) => setCountrySearchTerm(e.target.value)}
              />
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={11} />
            </div>
          </div>

          {/* List */}
          <div className="overflow-y-auto cd-scroll flex-1" style={{ maxHeight: 495 }}>
            {filteredCountries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                <Globe size={28} className="text-slate-200 mb-2" />
                <p className="text-[10px] font-semibold text-slate-400 italic">
                  {countries.length === 0 ? "No countries yet" : "No matches found"}
                </p>
                {isSuperAdmin && countries.length === 0 && (
                  <button onClick={() => setIsAddCountryOpen(true)}
                    className="mt-3 text-[10px] font-black text-[#0c53b7] border border-[#0c53b7]/30 hover:bg-[#0c53b7] hover:text-white px-3 py-1.5 rounded-xl transition-all">
                    + Add First Country
                  </button>
                )}
              </div>
            ) : (
              <div className="p-2 space-y-0.5">
                {filteredCountries.map((c) => {
                  const isSel = selectedCountryCode === c.code;
                  const isOn = c.is_active !== 0;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedCountryCode(c.code)}
                      className={`group cd-pill relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer ${
                        isSel
                          ? "bg-[#0c53b7] text-white shadow-md shadow-[#0c53b7]/25"
                          : isOn
                            ? "text-slate-700 hover:bg-slate-100/80"
                            : "text-slate-400 hover:bg-slate-50/80"
                      }`}
                    >
                      {/* Icon */}
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isSel ? "bg-white/15" : isOn ? "bg-[#0c53b7]/8 text-[#0c53b7]" : "bg-slate-100 text-slate-400"
                      }`}>
                        <Globe size={13} />
                      </div>

                      {/* Text */}
                      <div className="flex-1 min-w-0">
                        <div className={`text-xs truncate leading-tight ${isSel ? "font-bold" : "font-semibold"}`}>{c.name}</div>
                        {isSuperAdmin && !isOn && (
                          <div className="text-[8px] font-black uppercase tracking-wider text-slate-400 mt-0.5">Hidden</div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        {isSuperAdmin && (
                          <>
                            {/* Toggle */}
                            <button onClick={(e) => handleToggleCountry(e, c)} title={isOn ? "Hide from non-admins" : "Make visible"} className="flex-shrink-0">
                              <span className={`cd-toggle ${isOn ? (isSel ? "on-active" : "is-on") : (isSel ? "off-active" : "is-off")}`}>
                                <span className={`cd-knob ${isOn ? "is-on" : "is-off"}`} />
                              </span>
                            </button>
                            <button onClick={(e) => handleEditCountryClick(e, c)}
                              className={`p-1 rounded-lg transition-all ${isSel ? "text-white/70 hover:bg-white/15" : "text-amber-500 hover:bg-amber-50"}`} title="Edit">
                              <Edit size={10} />
                            </button>
                            <button onClick={(e) => handleDeleteCountry(e, c)}
                              className={`p-1 rounded-lg transition-all ${isSel ? "text-white/70 hover:bg-white/15" : "text-red-500 hover:bg-red-50"}`} title="Delete">
                              <Trash2 size={10} />
                            </button>
                          </>
                        )}
                      </div>
                      <ChevronRight size={13} className={`shrink-0 ${isSel ? "text-white/50" : "text-slate-300"}`} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ═══ COL 2: CATEGORIES (2/12) ═══ */}
        <div className="lg:col-span-2 border-r border-slate-100 flex flex-col bg-white">
          {/* Header */}
          <div className="px-4 pt-4 pb-3 border-b border-slate-100 shrink-0">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-amber-400/15 flex items-center justify-center">
                  <Folder size={11} className="text-amber-500" />
                </div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Folders</span>
                {categories.length > 0 && (
                  <span className="text-[9px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-full leading-none">{filteredCategories.length}</span>
                )}
              </div>
              {isSuperAdmin && (
                <button
                  onClick={() => { if (!selectedCountryCode) { toast.error("Select a country first!"); return; } setIsAddCategoryOpen(true); }}
                  className="flex items-center gap-1 text-[10px] font-black text-amber-600 hover:text-white hover:bg-amber-500 border border-amber-300/50 hover:border-amber-500 px-2 py-1 rounded-lg transition-all"
                >
                  <Plus size={10} /> Add
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="text" placeholder="Search folder…"
                className="w-full pl-7 pr-3 py-1.5 border border-slate-200 rounded-lg text-[11px] font-medium outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all bg-white placeholder-slate-400"
                value={categorySearchTerm}
                onChange={(e) => setCategorySearchTerm(e.target.value)}
              />
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={11} />
            </div>
          </div>

          {/* List */}
          <div className="overflow-y-auto cd-scroll flex-1" style={{ maxHeight: 495 }}>
            {!selectedCountryCode ? (
              <div className="flex flex-col items-center justify-center py-16 text-center px-3">
                <Globe size={24} className="text-slate-200 mb-2" />
                <p className="text-[10px] font-semibold text-slate-400 italic">Select a country first</p>
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center px-3">
                <Folder size={24} className="text-slate-200 mb-2" />
                <p className="text-[10px] font-semibold text-slate-400 italic">
                  {categories.length === 0 ? "No folders yet" : "No matches"}
                </p>
              </div>
            ) : (
              <div className="p-2 space-y-0.5">
                {filteredCategories.map((cat) => {
                  const isSel = selectedCategoryCode === cat.code;
                  return (
                    <div
                      key={cat.id}
                      onClick={() => setSelectedCategoryCode(cat.code)}
                      className={`group cd-pill flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer ${
                        isSel ? "bg-amber-500 text-white shadow-md shadow-amber-500/25" : "text-slate-700 hover:bg-amber-50/70"
                      }`}
                    >
                      <Folder size={14} className={`shrink-0 ${isSel ? "text-white fill-white/20" : "text-amber-500 fill-amber-50"}`} />
                      <span className={`flex-1 text-xs truncate ${isSel ? "font-bold" : "font-semibold"}`}>{cat.name}</span>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        {isSuperAdmin && (
                          <>
                            <button onClick={(e) => handleEditCategoryClick(e, cat)}
                              className={`p-1 rounded-lg transition-all ${isSel ? "text-white/70 hover:bg-white/15" : "text-amber-500 hover:bg-amber-100"}`} title="Edit">
                              <Edit size={10} />
                            </button>
                            <button onClick={(e) => handleDeleteCategory(e, cat)}
                              className={`p-1 rounded-lg transition-all ${isSel ? "text-white/70 hover:bg-white/15" : "text-red-500 hover:bg-red-50"}`} title="Delete">
                              <Trash2 size={10} />
                            </button>
                          </>
                        )}
                      </div>
                      <ChevronRight size={13} className={`shrink-0 ${isSel ? "text-white/50" : "text-slate-300"}`} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ═══ COL 3: DOCUMENTS (7/12) ═══ */}
        <div className="lg:col-span-7 flex flex-col bg-white">
          {/* Toolbar */}
          <div className="px-5 pt-4 pb-3 border-b border-slate-100 shrink-0">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative flex-1 min-w-[160px]">
                <input
                  type="text" placeholder="Search documents…"
                  className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-[11px] font-medium outline-none focus:ring-2 focus:ring-[#0c53b7]/20 focus:border-[#0c53b7] transition-all bg-slate-50 placeholder-slate-400"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={12} />
              </div>

              {isSuperAdmin && filteredFiles.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { if (selectedDocIds.length === filteredFiles.length) setSelectedDocIds([]); else setSelectedDocIds(filteredFiles.map(f => f.id)); }}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border border-slate-200"
                  >
                    {selectedDocIds.length === filteredFiles.length ? "Deselect All" : "Select All"}
                  </button>
                  {selectedDocIds.length > 0 && (
                    <button onClick={handleBulkDelete}
                      className="flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shadow-sm shadow-red-600/20">
                      <Trash2 size={11} /> Delete ({selectedDocIds.length})
                    </button>
                  )}
                </div>
              )}

              {selectedCountryCode && selectedCategoryCode && filteredFiles.length > 0 && (
                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full shrink-0">
                  {filteredFiles.length} doc{filteredFiles.length !== 1 ? "s" : ""}
                </span>
              )}
            </div>
          </div>

          {/* Documents Area */}
          <div className="flex-1 overflow-y-auto cd-scroll p-5" style={{ maxHeight: 440 }}>
            {!selectedCountryCode || !selectedCategoryCode ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center mb-3">
                  <FileText size={28} className="text-slate-250" style={{ color: "#e2e8f0" }} />
                </div>
                <p className="text-sm font-bold text-slate-400 mb-1">No selection made</p>
                <p className="text-xs text-slate-300 font-medium">
                  {!selectedCountryCode ? "Choose a country on the left to get started" : "Choose a folder to view its documents"}
                </p>
              </div>
            ) : filteredFiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <div className="w-16 h-16 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center mb-3">
                  <Upload size={24} style={{ color: "#e2e8f0" }} />
                </div>
                <p className="text-sm font-bold text-slate-400 mb-1">No documents here</p>
                <p className="text-xs text-slate-300 font-medium mb-4">
                  {searchTerm ? `No results for "${searchTerm}"` : `"${selectedCategoryName}" folder is empty`}
                </p>
                {isSuperAdmin && !searchTerm && (
                  <button onClick={() => setIsUploadModalOpen(true)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-[#0c53b7] hover:bg-[#093f8c] text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-sm shadow-[#0c53b7]/20 transition-all">
                    <Upload size={12} /> Upload First Document
                  </button>
                )}
              </div>
            ) : (
              <div className="cd-fade grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {paginatedFiles.map((file) => {
                  const isChecked = selectedDocIds.includes(file.id);
                  const { ext, style } = getExtStyle(file.file_path);
                  return (
                    <div
                      key={file.id}
                      className={`doc-card group relative bg-white rounded-2xl border ${isChecked ? "border-[#0c53b7] ring-2 ring-[#0c53b7]/10 shadow-md" : "border-slate-200/80 shadow-sm"} overflow-hidden flex flex-col`}
                    >
                      {/* Hover actions bar */}
                      {isSuperAdmin && (
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between z-10">
                          <input
                            type="checkbox" checked={isChecked}
                            onChange={(ev) => { ev.stopPropagation(); setSelectedDocIds(prev => isChecked ? prev.filter(id => id !== file.id) : [...prev, file.id]); }}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-[#0c53b7] cursor-pointer focus:ring-[#0c53b7] mt-0.5"
                          />
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleEditDocClick(file)}
                              className="p-1.5 bg-amber-50 text-amber-500 border border-amber-100 rounded-lg hover:bg-amber-100 transition-all shadow-sm" title="Edit">
                              <Edit size={10} />
                            </button>
                            <button onClick={() => handleDeleteDocument(file)}
                              className="p-1.5 bg-red-50 text-red-500 border border-red-100 rounded-lg hover:bg-red-100 transition-all shadow-sm" title="Delete">
                              <Trash2 size={10} />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Body */}
                      <div className="flex flex-col items-center text-center pt-9 pb-3 px-3 flex-1">
                        <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mb-2.5 ${style.bg} ${style.text} ${style.border}`}>
                          <FileText size={26} />
                        </div>
                        {ext && (
                          <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border mb-2 ${style.bg} ${style.text} ${style.border}`}>
                            {ext}
                          </span>
                        )}
                        <h3 className="text-[11px] font-bold text-slate-800 line-clamp-2 leading-snug flex-1 flex items-center justify-center px-1">
                          {file.file_name}
                        </h3>
                      </div>

                      {/* Footer */}
                      <div className="px-3 pb-3">
                        <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase tracking-wide mb-2 px-0.5">
                          <span>{file.file_date}</span>
                          <span>{file.file_size}</span>
                        </div>
                        <div className="flex gap-1.5">
                          <button onClick={() => handleView(file)} title="View"
                            className="flex-1 flex items-center justify-center py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-xl transition-all">
                            <Eye size={13} />
                          </button>
                          {canDownload && (
                            <button onClick={() => handleDownload(file)} title="Download"
                              className="flex-1 flex items-center justify-center py-2 bg-[#0c53b7] hover:bg-[#093f8c] text-white rounded-xl transition-all">
                              <Download size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pagination footer */}
          {selectedCountryCode && selectedCategoryCode && filteredFiles.length > 0 && (
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 shrink-0">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-[10px] font-semibold text-slate-500">
                  Showing <b className="text-slate-700">{(currentPage - 1) * pageSize + 1}</b>–<b className="text-slate-700">{Math.min(currentPage * pageSize, filteredFiles.length)}</b> of <b className="text-slate-700">{filteredFiles.length}</b> docs
                </span>

                <div className="flex items-center gap-1.5">
                  {totalPages > 1 && (
                    <>
                      <button onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 bg-white transition-all">
                        <ChevronLeft size={13} />
                      </button>
                      {Array.from({ length: Math.min(totalPages, 7) }).map((_, i) => {
                        const pg = i + 1;
                        return (
                          <button key={pg} onClick={() => setCurrentPage(pg)}
                            className={`w-7 h-7 rounded-lg text-[10px] font-bold border transition-all ${currentPage === pg ? "bg-[#0c53b7] border-[#0c53b7] text-white shadow-sm" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                            {pg}
                          </button>
                        );
                      })}
                      <button onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 bg-white transition-all">
                        <ChevronRight size={13} />
                      </button>
                    </>
                  )}
                  <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}
                    className="ml-1 px-2 py-1.5 border border-slate-200 rounded-lg text-[10px] font-bold text-slate-600 bg-white outline-none focus:border-[#0c53b7] cursor-pointer transition-all">
                    {[6, 12, 24, 50].map(n => <option key={n} value={n}>{n}/page</option>)}
                    <option value={99999}>All</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════ */}
      {/* MODALS                                        */}
      {/* ══════════════════════════════════════════════ */}

      {/* ADD COUNTRY */}
      {isAddCountryOpen && (
        <div className="cd-overlay fixed inset-0 z-[300] bg-slate-900/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="cd-modal bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-blue-50/50 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#0c53b7]/10 flex items-center justify-center"><Globe size={15} className="text-[#0c53b7]" /></div>
                <h3 className="text-sm font-black text-slate-800">Add Country</h3>
              </div>
              <button onClick={() => { setIsAddCountryOpen(false); setCountryFormData({ name: "", code: "", flag: "🌐" }); }} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><X size={16} /></button>
            </div>
            <form onSubmit={handleAddCountry} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Country Name *</label>
                <input type="text" required placeholder="e.g. New Zealand"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0c53b7]/20 focus:border-[#0c53b7] transition-all"
                  value={countryFormData.name}
                  onChange={(e) => { const v = e.target.value; setCountryFormData(p => ({ ...p, name: v, code: v.toLowerCase().trim().replace(/\s+/g, "-") })); }}
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Country Code *</label>
                <input type="text" required placeholder="e.g. nzl"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0c53b7]/20 focus:border-[#0c53b7] transition-all"
                  value={countryFormData.code}
                  onChange={(e) => setCountryFormData(p => ({ ...p, code: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" disabled={isSubmitting} onClick={() => { setIsAddCountryOpen(false); setCountryFormData({ name: "", code: "", flag: "🌐" }); }}
                  className="px-4 py-2 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={isSubmitting}
                  className="px-5 py-2 bg-[#0c53b7] hover:bg-[#093f8c] text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-sm shadow-[#0c53b7]/20 transition-all">
                  {isSubmitting ? "Adding…" : "Add Country"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD CATEGORY */}
      {isAddCategoryOpen && (
        <div className="cd-overlay fixed inset-0 z-[300] bg-slate-900/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="cd-modal bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-amber-50/40">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center"><Folder size={15} className="text-amber-500" /></div>
                <h3 className="text-sm font-black text-slate-800">Add Folder</h3>
              </div>
              <button onClick={() => { setIsAddCategoryOpen(false); setCategoryFormData({ name: "" }); }} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><X size={16} /></button>
            </div>
            <form onSubmit={handleAddCategory} className="p-6 space-y-4">
              <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-100 rounded-xl text-xs font-semibold text-amber-700">
                <Globe size={12} /> Adding to: <strong>{selectedCountryName}</strong>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Folder Name *</label>
                <input type="text" required placeholder="e.g. Visa Documents"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all"
                  value={categoryFormData.name}
                  onChange={(e) => setCategoryFormData({ name: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" disabled={isSubmitting} onClick={() => { setIsAddCategoryOpen(false); setCategoryFormData({ name: "" }); }}
                  className="px-4 py-2 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={isSubmitting}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-sm shadow-amber-500/20 transition-all">
                  {isSubmitting ? "Creating…" : "Create Folder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPLOAD DOCUMENT */}
      {isUploadModalOpen && (
        <div className="cd-overlay fixed inset-0 z-[300] bg-slate-900/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className={`cd-modal bg-white rounded-3xl border border-slate-200 shadow-2xl w-full ${selectedFiles.length > 0 ? "max-w-xl" : "max-w-md"} overflow-hidden transition-all duration-300`}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-50 flex items-center justify-center"><Upload size={15} className="text-red-600" /></div>
                <div>
                  <h3 className="text-sm font-black text-slate-800">Upload Documents</h3>
                  <p className="text-[10px] text-slate-400 font-semibold">{selectedCountryName} › {selectedCategoryName}</p>
                </div>
              </div>
              <button onClick={() => { setIsUploadModalOpen(false); setSelectedFiles([]); }} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><X size={16} /></button>
            </div>
            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              {selectedFiles.length === 0 ? (
                <div className="relative border-2 border-dashed border-slate-200 hover:border-[#0c53b7] rounded-2xl p-10 text-center cursor-pointer bg-slate-50/40 transition-all group/drop">
                  <input type="file" required multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,image/*"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length > 0) setSelectedFiles(files.map(f => ({ id: Math.random().toString(36).slice(2), file: f, title: f.name.substring(0, f.name.lastIndexOf(".")) || f.name })));
                    }}
                  />
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-[#0c53b7]/5 border border-[#0c53b7]/10 flex items-center justify-center group-hover/drop:bg-[#0c53b7]/10 transition-colors">
                      <Upload size={24} className="text-[#0c53b7]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-600">Drag & drop or browse files</p>
                      <p className="text-[10px] text-slate-400 font-semibold mt-1">PDF · Word · Excel · PowerPoint · Images · CSV (Max 7MB each)</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Files ({selectedFiles.length})</span>
                    <button type="button" onClick={() => setSelectedFiles([])} className="text-[10px] font-black text-red-500 hover:text-red-700 uppercase tracking-wider transition-colors">Clear All</button>
                  </div>
                  <div className="max-h-56 overflow-y-auto cd-scroll space-y-2">
                    {selectedFiles.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                        <div className="p-2 bg-[#0c53b7]/5 text-[#0c53b7] rounded-lg shrink-0"><FileText size={14} /></div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[11px] font-bold text-slate-700 truncate">{item.file.name}</div>
                          <div className="text-[9px] text-slate-400 font-bold uppercase">{(item.file.size / 1048576).toFixed(2)} MB</div>
                        </div>
                        <input type="text" value={item.title} required placeholder="Title"
                          onChange={(e) => setSelectedFiles(p => p.map(f => f.id === item.id ? { ...f, title: e.target.value } : f))}
                          className="w-32 px-2 py-1.5 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 outline-none focus:border-[#0c53b7] bg-white shrink-0"
                        />
                        <button type="button" onClick={() => setSelectedFiles(p => p.filter(f => f.id !== item.id))}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all shrink-0"><Trash2 size={12} /></button>
                      </div>
                    ))}
                  </div>
                  <div className="relative border border-dashed border-slate-200 hover:border-[#0c53b7] rounded-xl py-2.5 text-center cursor-pointer bg-slate-50/30 transition-all flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-wider text-slate-500">
                    <input type="file" multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,image/*"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length > 0) setSelectedFiles(p => [...p, ...files.map(f => ({ id: Math.random().toString(36).slice(2), file: f, title: f.name.substring(0, f.name.lastIndexOf(".")) || f.name }))]);
                      }}
                    />
                    <Plus size={12} className="text-[#0c53b7]" /> Add More Files
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" disabled={isSubmitting} onClick={() => { setIsUploadModalOpen(false); setSelectedFiles([]); }}
                  className="px-4 py-2 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={isSubmitting || selectedFiles.length === 0}
                  className="flex items-center gap-2 px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm shadow-red-600/20 disabled:opacity-50">
                  {isSubmitting ? <><Loader2 size={12} className="animate-spin" /> Uploading…</> : <><Upload size={12} /> Upload</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT COUNTRY */}
      {isEditCountryOpen && (
        <div className="cd-overlay fixed inset-0 z-[300] bg-slate-900/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="cd-modal bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-amber-50/30">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center"><Edit size={14} className="text-amber-600" /></div>
                <h3 className="text-sm font-black text-slate-800">Edit Country</h3>
              </div>
              <button onClick={() => { setIsEditCountryOpen(false); setEditingCountry(null); }} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><X size={16} /></button>
            </div>
            <form onSubmit={handleEditCountrySubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Country Name *</label>
                <input type="text" required placeholder="e.g. New Zealand"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all"
                  value={editCountryFormData.name}
                  onChange={(e) => { const v = e.target.value; setEditCountryFormData(p => ({ ...p, name: v, code: v.toLowerCase().trim().replace(/\s+/g, "-") })); }}
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Country Code *</label>
                <input type="text" required placeholder="e.g. nzl"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all"
                  value={editCountryFormData.code}
                  onChange={(e) => setEditCountryFormData(p => ({ ...p, code: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" disabled={isSubmitting} onClick={() => { setIsEditCountryOpen(false); setEditingCountry(null); }}
                  className="px-4 py-2 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={isSubmitting}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all">
                  {isSubmitting ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CATEGORY */}
      {isEditCategoryOpen && (
        <div className="cd-overlay fixed inset-0 z-[300] bg-slate-900/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="cd-modal bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-amber-50/30">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center"><Folder size={14} className="text-amber-500" /></div>
                <h3 className="text-sm font-black text-slate-800">Edit Folder</h3>
              </div>
              <button onClick={() => { setIsEditCategoryOpen(false); setEditingCategory(null); }} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><X size={16} /></button>
            </div>
            <form onSubmit={handleEditCategorySubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Folder Name *</label>
                <input type="text" required placeholder="e.g. Visa Documents"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all"
                  value={editCategoryFormData.name}
                  onChange={(e) => setEditCategoryFormData({ name: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" disabled={isSubmitting} onClick={() => { setIsEditCategoryOpen(false); setEditingCategory(null); }}
                  className="px-4 py-2 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={isSubmitting}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all">
                  {isSubmitting ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT DOCUMENT */}
      {isEditDocOpen && (
        <div className="cd-overlay fixed inset-0 z-[300] bg-slate-900/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="cd-modal bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#0c53b7]/8 flex items-center justify-center"><FileText size={14} className="text-[#0c53b7]" /></div>
                <h3 className="text-sm font-black text-slate-800">Edit Document</h3>
              </div>
              <button onClick={() => { setIsEditDocOpen(false); setEditingDoc(null); }} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><X size={16} /></button>
            </div>
            <form onSubmit={handleEditDocSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Document Title *</label>
                <input type="text" required placeholder="e.g. Visa Requirements Guide"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-[#0c53b7]/20 focus:border-[#0c53b7] transition-all"
                  value={editDocFormData.file_name}
                  onChange={(e) => setEditDocFormData(p => ({ ...p, file_name: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Replace File <span className="text-slate-300 normal-case font-semibold">(optional)</span></label>
                <div className="relative border-2 border-dashed border-slate-200 hover:border-[#0c53b7] rounded-2xl p-5 text-center cursor-pointer bg-slate-50/40 transition-all">
                  <input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,image/*"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={(e) => { const f = e.target.files[0]; if (f) setEditDocFormData(p => ({ ...p, newFile: f, file_name: p.file_name || f.name.substring(0, f.name.lastIndexOf(".")) || f.name })); }}
                  />
                  <div className="flex flex-col items-center gap-1.5">
                    <Upload size={16} className="text-[#0c53b7]" />
                    <span className="text-[10px] font-bold text-slate-600">
                      {editDocFormData.newFile ? editDocFormData.newFile.name : "Choose file to replace current"}
                    </span>
                    {editDocFormData.newFile && <span className="text-[9px] text-[#0c53b7] font-black">{(editDocFormData.newFile.size / 1048576).toFixed(2)} MB</span>}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" disabled={isSubmitting} onClick={() => { setIsEditDocOpen(false); setEditingDoc(null); }}
                  className="px-4 py-2 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={isSubmitting}
                  className="px-5 py-2 bg-[#0c53b7] hover:bg-[#093f8c] text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-sm shadow-[#0c53b7]/20 transition-all">
                  {isSubmitting ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CountryDetails;
