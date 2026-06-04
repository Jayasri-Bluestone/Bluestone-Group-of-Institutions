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
    if (!countryCode) {
      setCategories([]);
      return;
    }
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-categories?country_code=${countryCode}`, { headers });
      if (res.ok) {
        const categoriesData = await res.json();
        setCategories(categoriesData || []);
        
        // Auto select first category if not in list
        if (categoriesData?.length > 0) {
          const exists = categoriesData.some(cat => cat.code === selectedCategoryCode);
          if (!exists) {
            setSelectedCategoryCode(categoriesData[0].code);
          }
        } else {
          setSelectedCategoryCode("");
        }
      }
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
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
        
        // Auto select first country if not set
        if (countriesData?.length > 0 && !selectedCountryCode) {
          setSelectedCountryCode(countriesData[0].code);
        }
      }

      if (filesRes.ok) {
        setUploadedFiles(await filesRes.json() || []);
      }
    } catch (err) {
      console.error("Failed to load learning resources database:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDatabase();
  }, []);

  useEffect(() => {
    loadCategories(selectedCountryCode);
  }, [selectedCountryCode]);

  // Filter files matching current dynamic columns
  const activeFiles = useMemo(() => {
    return uploadedFiles.filter(
      f => f.country_id === selectedCountryCode && f.category_id === selectedCategoryCode
    );
  }, [uploadedFiles, selectedCountryCode, selectedCategoryCode]);

  // Search filter
  const filteredFiles = useMemo(() => {
    if (!searchTerm.trim()) return activeFiles;
    return activeFiles.filter(file => 
      file.file_name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [activeFiles, searchTerm]);

  // Filter countries based on search term
  const filteredCountries = useMemo(() => {
    if (!countrySearchTerm.trim()) return countries;
    return countries.filter(c => 
      c.name.toLowerCase().includes(countrySearchTerm.toLowerCase()) ||
      c.code.toLowerCase().includes(countrySearchTerm.toLowerCase())
    );
  }, [countries, countrySearchTerm]);

  // Filter categories based on search term
  const filteredCategories = useMemo(() => {
    if (!categorySearchTerm.trim()) return categories;
    return categories.filter(cat => 
      cat.name.toLowerCase().includes(categorySearchTerm.toLowerCase()) ||
      cat.code.toLowerCase().includes(categorySearchTerm.toLowerCase())
    );
  }, [categories, categorySearchTerm]);

  // Reset page and selection when country, category, search term, or page size changes
  useEffect(() => {
    setCurrentPage(1);
    setSelectedDocIds([]);
  }, [selectedCountryCode, selectedCategoryCode, searchTerm, pageSize]);

  // Dynamic pagination selector
  const paginatedFiles = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredFiles.slice(startIndex, startIndex + pageSize);
  }, [filteredFiles, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredFiles.length / pageSize);

  // Download trigger
  const handleDownload = (file) => {
    if (!canDownload) {
      toast.error("You do not have permission to download learning resources.");
      return;
    }
    const absoluteUrl = `${API_BASE_URL_PORTAL}/${file.file_path}`;
    window.open(absoluteUrl, "_blank");
    toast.success(`Downloading ${file.file_name}...`);
  };

  // View trigger - opens preview in a new tab without direct download options
  const handleView = (file) => {
    const absoluteUrl = `${API_BASE_URL_PORTAL}/${file.file_path}`;
    const ext = String(file.file_path || '').split('.').pop().toLowerCase();
    
    let viewUrl = absoluteUrl;
    if (ext === 'pdf') {
      viewUrl = `${absoluteUrl}#toolbar=0&navpanes=0&scrollbar=0`;
    } else if (['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'].includes(ext)) {
      viewUrl = `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(absoluteUrl)}`;
    }
    
    window.open(viewUrl, "_blank");
    toast.success(`Opening ${file.file_name} for viewing in a new tab...`);
  };

  // Add Dynamic Country
  const handleAddCountry = async (e) => {
    e.preventDefault();
    if (!countryFormData.name.trim() || !countryFormData.code.trim()) {
      toast.error("Please fill in all country fields.");
      return;
    }

    setIsSubmitting(true);
    const tid = toast.loading("Adding destination country...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-countries`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify(countryFormData)
      });
      if (res.ok) {
        toast.success("Country added dynamically!", { id: tid });
        setIsAddCountryOpen(false);
        // Pre-select the newly added country code
        const codeNormalized = String(countryFormData.code).trim().toLowerCase().replace(/\s+/g, '-');
        setSelectedCountryCode(codeNormalized);
        setCountryFormData({ name: "", code: "", flag: "🌐" });
        loadDatabase();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || "Failed to add country", { id: tid });
      }
    } catch {
      toast.error("Network error. Failed to add country.", { id: tid });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Dynamic Country
  const handleDeleteCountry = async (e, country) => {
    e.stopPropagation();
    const confirmed = await confirmToast(`Are you sure you want to delete ${country.name}? This will hide all documents inside it.`, "Delete");
    if (!confirmed) return;

    const tid = toast.loading("Deleting country...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-countries/${country.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("Country deleted successfully!", { id: tid });
        if (selectedCountryCode === country.code) {
          setSelectedCountryCode("");
        }
        loadDatabase();
      } else {
        toast.error("Failed to delete country", { id: tid });
      }
    } catch {
      toast.error("Network error, deletion failed", { id: tid });
    }
  };

  // Add Dynamic Category
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!categoryFormData.name.trim()) {
      toast.error("Please enter a category name");
      return;
    }
    if (!selectedCountryCode) {
      toast.error("Please select a destination country first.");
      return;
    }

    setIsSubmitting(true);
    const tid = toast.loading("Adding folder category...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({
          name: categoryFormData.name,
          country_code: selectedCountryCode
        })
      });
      if (res.ok) {
        toast.success("Category folder created dynamically!", { id: tid });
        setIsAddCategoryOpen(false);
        const codeNormalized = String(categoryFormData.name).trim().toLowerCase().replace(/\s+/g, '-');
        setSelectedCategoryCode(codeNormalized);
        setCategoryFormData({ name: "" });
        loadCategories(selectedCountryCode);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || "Failed to add category", { id: tid });
      }
    } catch {
      toast.error("Network error. Failed to add category.", { id: tid });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Dynamic Category
  const handleDeleteCategory = async (e, category) => {
    e.stopPropagation();
    const confirmed = await confirmToast(`Are you sure you want to delete "${category.name}" folder?`, "Delete");
    if (!confirmed) return;

    const tid = toast.loading("Deleting folder...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-categories/${category.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("Folder category deleted successfully!", { id: tid });
        if (selectedCategoryCode === category.code) {
          setSelectedCategoryCode("");
        }
        loadCategories(selectedCountryCode);
      } else {
        toast.error("Failed to delete category", { id: tid });
      }
    } catch {
      toast.error("Network error, deletion failed", { id: tid });
    }
  };

  // Upload Document Submit
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      toast.error("Please select at least one file to upload");
      return;
    }

    // Check if any file has an empty custom title
    const hasEmptyTitle = selectedFiles.some(item => !item.title.trim());
    if (hasEmptyTitle) {
      toast.error("Please ensure all files have a valid title");
      return;
    }

    setIsSubmitting(true);
    const form = new FormData();
    form.append("country_id", selectedCountryCode);
    form.append("category_id", selectedCategoryCode);

    // Append all selected files
    selectedFiles.forEach((item) => {
      form.append("files", item.file);
    });

    // Append titles as a JSON array
    const titlesArr = selectedFiles.map(f => f.title.trim());
    form.append("titles", JSON.stringify(titlesArr));

    const tid = toast.loading(
      selectedFiles.length === 1 
        ? "Uploading 1 learning resource..." 
        : `Uploading ${selectedFiles.length} learning resources...`
    );

    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-resources/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: form
      });
      
      if (res.ok) {
        toast.success(
          selectedFiles.length === 1 
            ? "Document uploaded successfully!" 
            : `${selectedFiles.length} documents uploaded successfully!`, 
          { id: tid }
        );
        setIsUploadModalOpen(false);
        setSelectedFiles([]);
        loadDatabase();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || errData.error || "Upload failed. Supported formats: PDF, Images, Office Docs, CSV, TXT.", { id: tid });
      }
    } catch {
      toast.error("Network error. Upload failed.", { id: tid });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Document
  const handleDeleteDocument = async (file) => {
    const confirmed = await confirmToast(`Are you sure you want to delete "${file.file_name}"?`, "Delete");
    if (!confirmed) return;

    const tid = toast.loading("Deleting document...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-resources/${file.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      });
      if (res.ok) {
        toast.success("Document deleted successfully!", { id: tid });
        loadDatabase();
      } else {
        toast.error("Failed to delete document", { id: tid });
      }
    } catch {
      toast.error("Network error, deletion failed", { id: tid });
    }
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
      let failedCount = 0;
      
      for (const id of selectedDocIds) {
        try {
          const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-resources/${id}`, {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`
            }
          });
          if (res.ok) {
            deletedCount++;
          } else {
            failedCount++;
          }
        } catch {
          failedCount++;
        }
      }

      if (deletedCount > 0) {
        toast.success(`Successfully deleted ${deletedCount} documents!`, { id: tid });
      } else {
        toast.error("Failed to delete selected documents", { id: tid });
      }

      setSelectedDocIds([]);
      loadDatabase();
    } catch (err) {
      toast.error("Network error during bulk deletion", { id: tid });
    }
  };

  // Edit Country Handlers
  const handleEditCountryClick = (e, country) => {
    e.stopPropagation();
    setEditingCountry(country);
    setEditCountryFormData({ name: country.name, code: country.code, flag: country.flag || "🌐" });
    setIsEditCountryOpen(true);
  };

  const handleEditCountrySubmit = async (e) => {
    e.preventDefault();
    if (!editCountryFormData.name.trim() || !editCountryFormData.code.trim()) {
      toast.error("Please fill in all country fields.");
      return;
    }

    setIsSubmitting(true);
    const tid = toast.loading("Updating country...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-countries/${editingCountry.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify(editCountryFormData)
      });
      if (res.ok) {
        toast.success("Country updated successfully!", { id: tid });
        setIsEditCountryOpen(false);
        const codeNormalized = String(editCountryFormData.code).trim().toLowerCase().replace(/\s+/g, '-');
        if (selectedCountryCode === editingCountry.code) {
          setSelectedCountryCode(codeNormalized);
        }
        setEditingCountry(null);
        loadDatabase();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || "Failed to update country", { id: tid });
      }
    } catch {
      toast.error("Network error. Failed to update country.", { id: tid });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit Category Handlers
  const handleEditCategoryClick = (e, cat) => {
    e.stopPropagation();
    setEditingCategory(cat);
    setEditCategoryFormData({ name: cat.name });
    setIsEditCategoryOpen(true);
  };

  const handleEditCategorySubmit = async (e) => {
    e.preventDefault();
    if (!editCategoryFormData.name.trim()) {
      toast.error("Please enter a category name");
      return;
    }

    setIsSubmitting(true);
    const tid = toast.loading("Updating category folder...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-categories/${editingCategory.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({
          name: editCategoryFormData.name
        })
      });
      if (res.ok) {
        toast.success("Category folder updated successfully!", { id: tid });
        setIsEditCategoryOpen(false);
        const codeNormalized = String(editCategoryFormData.name).trim().toLowerCase().replace(/\s+/g, '-');
        if (selectedCategoryCode === editingCategory.code) {
          setSelectedCategoryCode(codeNormalized);
        }
        setEditingCategory(null);
        loadCategories(selectedCountryCode);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || "Failed to update category", { id: tid });
      }
    } catch {
      toast.error("Network error. Failed to update category.", { id: tid });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit Document Handlers
  const handleEditDocClick = (file) => {
    setEditingDoc(file);
    setEditDocFormData({ file_name: file.file_name, newFile: null });
    setIsEditDocOpen(true);
  };

  const handleEditDocSubmit = async (e) => {
    e.preventDefault();
    if (!editDocFormData.file_name.trim()) {
      toast.error("Please enter a document title");
      return;
    }

    setIsSubmitting(true);
    const form = new FormData();
    form.append("file_name", editDocFormData.file_name.trim());
    if (editDocFormData.newFile) {
      form.append("file", editDocFormData.newFile);
    }

    const tid = toast.loading("Updating learning resource...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/learning-resources/${editingDoc.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: form
      });
      if (res.ok) {
        toast.success("Document updated successfully!", { id: tid });
        setIsEditDocOpen(false);
        setEditingDoc(null);
        loadDatabase();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || errData.error || "Failed to update document", { id: tid });
      }
    } catch {
      toast.error("Network error. Failed to update document.", { id: tid });
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCountryName = countries.find(c => c.code === selectedCountryCode)?.name || "";
  const selectedCategoryName = categories.find(c => c.code === selectedCategoryCode)?.name || "";

  return (
    <div className="flex flex-col min-h-screen font-sans">
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
      
      {/* Top Header & Breadcrumbs bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pt-2">
        <div>
          {/* Breadcrumbs matching Dashboard > Learning Resources */}
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold uppercase tracking-wider">
            <span className="cursor-pointer hover:text-slate-600 transition-colors" onClick={() => navigate("/portal/dashboard")}>Dashboard</span>
            <ChevronRight size={10} className="text-slate-300" />
            <span className="text-slate-500 font-black">Learning Resources</span>
          </div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight uppercase mt-1">
            Learning Resources
          </h1>
        </div>
        
        {/* Top-Right Actions */}
        <div className="flex items-center gap-3">
          {isSuperAdmin && selectedCountryCode && selectedCategoryCode && (
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-red-700 shadow-md shadow-red-600/10 transition-all border border-transparent font-bold"
            >
              <Plus size={16} /> Upload Document
            </button>
          )}
        
        </div>
      </div>

      {/* Three-Column Explorer Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex-1 min-h-[550px]">
        
        {/* COLUMN 1: Countries Sidebar */}
        <div className="lg:col-span-2 border-r border-slate-200 flex flex-col h-full bg-white">
          <div className="p-5 border-b border-slate-100 bg-slate-50/50 shrink-0 flex justify-between items-center">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest">Countries</h2>
            {isSuperAdmin && (
              <button
                onClick={() => setIsAddCountryOpen(true)}
                className="text-xs font-black text-red-600 hover:text-red-800 transition-colors uppercase tracking-wider flex items-center gap-0.5"
              >
                + ADD
              </button>
            )}
          </div>

          {/* Countries Search Input */}
          <div className="p-3 border-b border-slate-100 bg-slate-50/30 shrink-0">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search Country..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-[11px] font-semibold outline-none focus:ring-2 focus:ring-[#0c53b7]/20 focus:border-[#0c53b7] transition-all bg-white"
                value={countrySearchTerm}
                onChange={(e) => setCountrySearchTerm(e.target.value)}
              />
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={12} />
            </div>
          </div>

          <div className="overflow-y-auto custom-scrollbar divide-y divide-slate-100 flex-1 h-[530px] max-h-[530px]">
            {filteredCountries.map((c) => {
              const isActive = selectedCountryCode === c.code;
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedCountryCode(c.code)}
                  className={`group w-full flex items-center justify-between p-4 cursor-pointer transition-all outline-none ${
                    isActive 
                      ? "bg-[#0c53b7] text-white" 
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border shrink-0 select-none overflow-hidden transition-colors ${
                      isActive 
                        ? "bg-white/10 border-white/20 text-white" 
                        : "bg-blue-50 border-blue-100 text-[#0c53b7]"
                    }`}>
                      <Globe size={15} />
                    </div>
                    <span className={`text-sm tracking-tight truncate ${isActive ? "font-bold" : "font-semibold"}`}>
                      {c.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isSuperAdmin && (
                      <>
                        <button
                          onClick={(e) => handleEditCountryClick(e, c)}
                          className={`p-1 rounded hover:bg-amber-500 hover:text-white transition-all opacity-0 group-hover:opacity-100 ${isActive ? "text-white/70 hover:bg-white/20 hover:text-white" : "text-amber-500"}`}
                          title="Edit Country"
                        >
                          <Edit size={12} />
                        </button>
                        <button
                          onClick={(e) => handleDeleteCountry(e, c)}
                          className={`p-1 rounded hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100 ${isActive ? "text-white/70 hover:bg-white/20 hover:text-white" : "text-red-500"}`}
                          title="Delete Country"
                        >
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                    <ChevronRight size={16} className={isActive ? "text-white" : "text-slate-300"} />
                  </div>
                </div>
              );
            })}
            {filteredCountries.length === 0 && (
              <div className="text-center text-slate-400 text-xs py-20 italic px-4">
                {countries.length === 0 ? "No countries added yet." : "No countries match search."}
              </div>
            )}
          </div>
        </div>

        {/* COLUMN 2: Select Category */}
        <div className="lg:col-span-2 border-r border-slate-200 flex flex-col h-full bg-white">
          <div className="p-5 border-b border-slate-100 bg-slate-50/50 shrink-0 flex justify-between items-center">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest">Select Category</h2>
            {isSuperAdmin && (
              <button
                onClick={() => {
                  if (!selectedCountryCode) {
                    toast.error("Please select a Country first before adding a category folder!");
                    return;
                  }
                  setIsAddCategoryOpen(true);
                }}
                className="text-xs font-black text-red-600 hover:text-red-800 transition-colors uppercase tracking-wider flex items-center gap-0.5"
              >
                + ADD
              </button>
            )}
          </div>

          {/* Categories Search Input */}
          <div className="p-3 border-b border-slate-100 bg-slate-50/30 shrink-0">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search Category..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-[11px] font-semibold outline-none focus:ring-2 focus:ring-[#0c53b7]/20 focus:border-[#0c53b7] transition-all bg-white"
                value={categorySearchTerm}
                onChange={(e) => setCategorySearchTerm(e.target.value)}
              />
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={12} />
            </div>
          </div>

          <div className="overflow-y-auto custom-scrollbar divide-y divide-slate-100 flex-1 h-[530px] max-h-[530px]">
            {filteredCategories.map((cat) => {
              const isActive = selectedCategoryCode === cat.code;
              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategoryCode(cat.code)}
                  className={`group w-full flex items-center justify-between p-4 cursor-pointer transition-all outline-none ${
                    isActive 
                      ? "bg-[#0c53b7] text-white" 
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <Folder 
                      size={18} 
                      className={`shrink-0 ${
                        isActive 
                          ? "text-white fill-white/20" 
                          : "text-amber-500 fill-amber-50"
                      }`} 
                    />
                    <span className={`text-xs tracking-tight truncate text-left ${isActive ? "font-bold" : "font-semibold"}`}>
                      {cat.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isSuperAdmin && (
                      <>
                        <button
                          onClick={(e) => handleEditCategoryClick(e, cat)}
                          className={`p-1 rounded hover:bg-amber-500 hover:text-white transition-all opacity-0 group-hover:opacity-100 ${isActive ? "text-white/70 hover:bg-white/20 hover:text-white" : "text-amber-500"}`}
                          title="Edit Folder"
                        >
                          <Edit size={12} />
                        </button>
                        <button
                          onClick={(e) => handleDeleteCategory(e, cat)}
                          className={`p-1 rounded hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100 ${isActive ? "text-white/70 hover:bg-white/20 hover:text-white" : "text-red-500"}`}
                          title="Delete Folder"
                        >
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                    <ChevronRight size={14} className={isActive ? "text-white" : "text-slate-300"} />
                  </div>
                </div>
              );
            })}
            {filteredCategories.length === 0 && (
              <div className="text-center text-slate-400 text-xs py-20 italic px-4">
                {categories.length === 0 ? "No categories added yet." : "No folders match search."}
              </div>
            )}
          </div>
        </div>

        {/* COLUMN 3: Documents List & Search */}
        <div className="lg:col-span-8 flex flex-col h-full bg-white">
          
          {/* Top Search Document bar */}
          <div className="p-5 border-b border-slate-100 bg-slate-50/50 shrink-0">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search Document"
                className="w-full pl-4 pr-10 py-2 border border-slate-200 rounded-lg text-xs font-semibold outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            </div>
          </div>

          {/* Documents Grid */}
          <div className="p-6 overflow-y-auto custom-scrollbar flex-1 h-[510px] max-h-[510px]">
            <div className="flex justify-between items-center mb-4 shrink-0 flex-wrap gap-3">
              <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">Documents</h2>
              
              {isSuperAdmin && filteredFiles.length > 0 && (
                <div className="flex items-center gap-3">
                  {/* Select All Button */}
                  <button
                    onClick={() => {
                      if (selectedDocIds.length === filteredFiles.length) {
                        setSelectedDocIds([]);
                      } else {
                        setSelectedDocIds(filteredFiles.map(f => f.id));
                      }
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border border-slate-200"
                  >
                    {selectedDocIds.length === filteredFiles.length ? "Deselect All" : "Select All"}
                  </button>

                  {/* Bulk Delete Button */}
                  {selectedDocIds.length > 0 && (
                    <button
                      onClick={handleBulkDelete}
                      className="flex items-center gap-1 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shadow-md shadow-red-600/10"
                    >
                      <Trash2 size={12} /> Delete Selected ({selectedDocIds.length})
                    </button>
                  )}
                </div>
              )}
            </div>
            
            {selectedCountryCode && selectedCategoryCode ? (
              filteredFiles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 animate-in fade-in duration-200">
                  {paginatedFiles.map((file) => (
                    <div
                      key={file.id}
                      className={`group bg-white rounded-2xl border ${selectedDocIds.includes(file.id) ? "border-[#0c53b7] ring-2 ring-[#0c53b7]/10" : "border-slate-200/80"} p-4 shadow-sm flex flex-col justify-between items-center text-center hover:shadow-md hover:border-slate-300 transition-all duration-200 min-h-[235px] relative`}
                    >
                      {/* Checkbox for Bulk Selection (Super Admin only) */}
                      {isSuperAdmin && (
                        <div className="absolute top-2 left-2 z-10">
                          <input
                            type="checkbox"
                            checked={selectedDocIds.includes(file.id)}
                            onChange={(e) => {
                              e.stopPropagation();
                              if (selectedDocIds.includes(file.id)) {
                                setSelectedDocIds(prev => prev.filter(id => id !== file.id));
                              } else {
                                setSelectedDocIds(prev => [...prev, file.id]);
                              }
                            }}
                            className="w-3.5 h-3.5 rounded text-[#0c53b7] border-slate-300 focus:ring-[#0c53b7] cursor-pointer"
                          />
                        </div>
                      )}

                      {/* Edit button (Super Admin only) */}
                      {isSuperAdmin && (
                        <button
                          onClick={() => handleEditDocClick(file)}
                          className="absolute top-2 right-10 p-1.5 bg-amber-50 text-amber-500 border border-amber-100 rounded-lg hover:bg-amber-100 transition-all shadow-sm opacity-0 group-hover:opacity-100"
                          title="Edit Document Title"
                        >
                          <Edit size={12} />
                        </button>
                      )}

                      {/* Delete button (Super Admin only) */}
                      {isSuperAdmin && (
                        <button
                          onClick={() => handleDeleteDocument(file)}
                          className="absolute top-2 right-2 p-1.5 bg-red-50 text-red-500 border border-red-100 rounded-lg hover:bg-red-100 transition-all shadow-sm opacity-0 group-hover:opacity-100"
                          title="Delete Document"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}

                      {/* Big Blue Document Icon */}
                      <div className="p-4 bg-blue-50/50 text-[#0c53b7] rounded-xl mb-3 shrink-0">
                        <FileText size={44} className="fill-[#0c53b7]/5" />
                      </div>

                      {/* Document Name */}
                      <h3 className="text-xs font-bold text-slate-800 line-clamp-2 px-1 mb-3 flex-1 flex items-center justify-center leading-snug">
                        {file.file_name}
                      </h3>

                      {/* Horizontal Divider */}
                      <div className="w-full border-t border-slate-100 my-2 shrink-0" />

                      {/* Bottom Metadata */}
                      <div className="w-full flex justify-between text-[10px] font-black text-slate-400 uppercase tracking-tight px-1 mb-3 shrink-0">
                        <span>{file.file_date}</span>
                        <span>{file.file_size}</span>
                      </div>

                      {/* Download and View Buttons */}
                      <div className="w-full flex gap-2 shrink-0">
                        <button
                          onClick={() => handleView(file)}
                          className={`flex-1 flex items-center justify-center gap-1 bg-slate-600 hover:bg-slate-700 text-white py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all ${!canDownload ? "w-full flex-none" : ""}`}
                        >
                          View <Eye size={12} />
                        </button>
                        {canDownload && (
                          <button
                            onClick={() => handleDownload(file)}
                            className="flex-1 flex items-center justify-center gap-1 bg-[#0c53b7] hover:bg-[#093f8c] text-white py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all"
                          >
                            Download <Download size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-slate-400 text-xs py-20 italic bg-slate-50/50 border border-dashed border-slate-200 rounded-2xl">
                  No documents uploaded inside "{selectedCategoryName}" folder yet.
                </div>
              )
            ) : (
              <div className="text-center text-slate-400 text-xs py-20 bg-slate-50/50 border border-dashed border-slate-200 rounded-2xl">
                Please select a Country and a Category to view documents.
              </div>
            )}
          </div>

          {/* Premium Pagination Component as a pinned footer */}
          {selectedCountryCode && selectedCategoryCode && filteredFiles.length > 0 && (
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Page Info */}
                <div className="text-xs text-slate-500 font-semibold">
                  Showing <span className="font-bold text-slate-800">{filteredFiles.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}</span> to{" "}
                  <span className="font-bold text-slate-800">
                    {Math.min(currentPage * pageSize, filteredFiles.length)}
                  </span>{" "}
                  of <span className="font-bold text-slate-800">{filteredFiles.length}</span> documents
                </div>

                {/* Pagination Buttons */}
                {totalPages > 1 && (
                  <div className="flex items-center gap-1 flex-wrap justify-center">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent transition-all bg-white"
                      title="Previous Page"
                    >
                      <ChevronLeft size={14} />
                    </button>

                    {Array.from({ length: totalPages }).map((_, idx) => {
                      const pageNum = idx + 1;
                      const isActive = currentPage === pageNum;
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-8 h-8 rounded-xl text-xs font-bold transition-all border ${
                            isActive
                              ? "bg-[#0c53b7] border-[#0c53b7] text-white shadow-sm"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}

                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent transition-all bg-white"
                      title="Next Page"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                )}

                {/* Page Size Selector */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Page Size:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="p-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 bg-white outline-none focus:border-[#0c53b7] cursor-pointer shadow-sm transition-all"
                  >
                    <option value={6}>6 items</option>
                    <option value={12}>12 items</option>
                    <option value={24}>24 items</option>
                    <option value={50}>50 items</option>
                    <option value={99999}>All</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* MODAL 1: ADD DYNAMIC COUNTRY */}
      {isAddCountryOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Add Dynamic Country</h3>
              <button 
                onClick={() => {
                  setIsAddCountryOpen(false);
                  setCountryFormData({ name: "", code: "", flag: "🌐" });
                }} 
                className="p-1 text-slate-400 hover:text-red-500 rounded-full transition-all"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddCountry} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Country Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. New Zealand"
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none text-xs font-semibold text-slate-700 bg-slate-50"
                  value={countryFormData.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    const codeVal = val.toLowerCase().trim().replace(/\s+/g, '-');
                    setCountryFormData(prev => ({ ...prev, name: val, code: codeVal }));
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Country Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. nzl"
                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none text-xs font-semibold text-slate-700 bg-slate-50"
                    value={countryFormData.code}
                    onChange={(e) => setCountryFormData(prev => ({ ...prev, code: e.target.value }))}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddCountryOpen(false);
                    setCountryFormData({ name: "", code: "", flag: "🌐" });
                  }}
                  className="px-4 py-2.5 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Saving..." : "Add Country"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD DYNAMIC CATEGORY */}
      {isAddCategoryOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Add Dynamic Folder</h3>
              <button 
                onClick={() => {
                  setIsAddCategoryOpen(false);
                  setCategoryFormData({ name: "" });
                }} 
                className="p-1 text-slate-400 hover:text-red-500 rounded-full transition-all"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddCategory} className="p-6 space-y-4">
              {/* Context display target */}
              <div className="p-3.5 bg-red-50/50 border border-red-100/50 rounded-xl space-y-1 text-xs">
                <div className="font-bold text-slate-500">Adding folder for: <span className="text-red-700 font-extrabold">{selectedCountryName}</span></div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Folder/Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Financial Documents"
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none text-xs font-semibold text-slate-700 bg-slate-50"
                  value={categoryFormData.name}
                  onChange={(e) => setCategoryFormData({ name: e.target.value })}
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddCategoryOpen(false);
                    setCategoryFormData({ name: "" });
                  }}
                  className="px-4 py-2.5 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Creating..." : "Create Folder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: UPLOAD DOCUMENT */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`bg-white rounded-3xl border border-slate-200 shadow-2xl w-full ${selectedFiles.length > 0 ? "max-w-xl" : "max-w-md"} overflow-hidden transition-all duration-300 animate-in zoom-in-95`}>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-2">
                <Upload className="text-red-600" size={20} />
                <h3 className="text-base font-black text-slate-800 uppercase tracking-tight">Upload Documents</h3>
              </div>
              <button 
                onClick={() => {
                  setIsUploadModalOpen(false);
                  setSelectedFiles([]);
                }} 
                className="p-1 text-slate-400 hover:text-red-500 rounded-full transition-all"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              {/* Context display target */}
              <div className="p-3.5 bg-red-50/50 border border-red-100/50 rounded-xl space-y-1 text-xs">
                <div className="font-bold text-slate-500">Destination: <span className="text-red-700 font-extrabold">{selectedCountryName}</span></div>
                <div className="font-bold text-slate-500">Category Folder: <span className="text-red-700 font-extrabold">{selectedCategoryName}</span></div>
              </div>

              {/* File Staging / Drag & Drop Area */}
              {selectedFiles.length === 0 ? (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Files (PDF, Image, Word, PowerPoint, Excel, Text)</label>
                  <div className="border-2 border-dashed border-slate-200 hover:border-red-500 rounded-2xl p-8 text-center cursor-pointer relative bg-slate-50/50 transition-all">
                    <input
                      type="file"
                      required
                      multiple
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,image/*"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length > 0) {
                          const newFiles = files.map(file => {
                            const base = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
                            return {
                              id: Math.random().toString(36).substring(2, 9),
                              file,
                              title: base
                            };
                          });
                          setSelectedFiles(newFiles);
                        }
                      }}
                    />
                    <div className="flex flex-col items-center gap-2.5">
                      <div className="p-3 bg-red-50 text-red-600 rounded-2xl shrink-0">
                        <Upload size={24} />
                      </div>
                      <span className="text-xs font-bold text-slate-600">
                        Drag & drop or choose files to upload
                      </span>
                      <span className="text-[10px] text-slate-400">Supports PDF, Image, Word, Excel, CSV, TXT (Max 7MB each)</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex justify-between items-center">
                    <span>Files to Upload ({selectedFiles.length})</span>
                    <button
                      type="button"
                      onClick={() => setSelectedFiles([])}
                      className="text-red-500 hover:text-red-700 transition-colors uppercase tracking-wider font-extrabold text-[9px]"
                    >
                      Clear All
                    </button>
                  </label>
                  
                  <div className="max-h-[250px] overflow-y-auto pr-1 space-y-2.5">
                    {selectedFiles.map((item) => (
                      <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200/80 rounded-2xl relative group/item">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="p-2 bg-blue-50 text-[#0c53b7] rounded-lg shrink-0">
                            <FileText size={16} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-700 truncate" title={item.file.name}>
                              {item.file.name}
                            </div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase">
                              {(item.file.size / (1024 * 1024)).toFixed(2)} MB
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 flex-1 sm:flex-none">
                          <input
                            type="text"
                            placeholder="Document Title"
                            value={item.title}
                            required
                            onChange={(e) => {
                              const val = e.target.value;
                              setSelectedFiles(prev => prev.map(f => f.id === item.id ? { ...f, title: val } : f));
                            }}
                            className="w-full sm:w-[180px] p-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:border-red-500 outline-none bg-white focus:ring-2 focus:ring-red-500/10 transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setSelectedFiles(prev => prev.filter(f => f.id !== item.id))}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all shrink-0"
                            title="Remove File"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add More Files Area */}
                  <div className="relative border border-dashed border-slate-200 hover:border-red-500 rounded-2xl p-4 text-center cursor-pointer bg-slate-50/20 hover:bg-slate-50/50 transition-all flex items-center justify-center gap-2 text-xs font-black uppercase tracking-wider text-slate-600">
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,image/*"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length > 0) {
                          const newFiles = files.map(file => {
                            const base = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
                            return {
                              id: Math.random().toString(36).substring(2, 9),
                              file,
                              title: base
                            };
                          });
                          setSelectedFiles(prev => [...prev, ...newFiles]);
                        }
                      }}
                    />
                    <Plus size={14} className="text-red-600" />
                    <span>Add More Files</span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsUploadModalOpen(false);
                    setSelectedFiles([]);
                  }}
                  className="px-4 py-2.5 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-red-700 shadow-md shadow-red-600/15 transition-all font-bold"
                  disabled={isSubmitting || selectedFiles.length === 0}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Uploading...
                    </>
                  ) : (
                    <>
                      <Upload size={14} /> Upload
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT DYNAMIC COUNTRY */}
      {isEditCountryOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Edit Country</h3>
              <button 
                onClick={() => {
                  setIsEditCountryOpen(false);
                  setEditingCountry(null);
                }} 
                className="p-1 text-slate-400 hover:text-red-500 rounded-full transition-all"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditCountrySubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Country Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. New Zealand"
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none text-xs font-semibold text-slate-700 bg-slate-50"
                  value={editCountryFormData.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    const codeVal = val.toLowerCase().trim().replace(/\s+/g, '-');
                    setEditCountryFormData(prev => ({ ...prev, name: val, code: codeVal }));
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Country Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. nzl"
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none text-xs font-semibold text-slate-700 bg-slate-50"
                  value={editCountryFormData.code}
                  onChange={(e) => setEditCountryFormData(prev => ({ ...prev, code: e.target.value }))}
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditCountryOpen(false);
                    setEditingCountry(null);
                  }}
                  className="px-4 py-2.5 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT DYNAMIC CATEGORY */}
      {isEditCategoryOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Edit Folder Name</h3>
              <button 
                onClick={() => {
                  setIsEditCategoryOpen(false);
                  setEditingCategory(null);
                }} 
                className="p-1 text-slate-400 hover:text-red-500 rounded-full transition-all"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditCategorySubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Folder/Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Financial Documents"
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none text-xs font-semibold text-slate-700 bg-slate-50"
                  value={editCategoryFormData.name}
                  onChange={(e) => setEditCategoryFormData({ name: e.target.value })}
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditCategoryOpen(false);
                    setEditingCategory(null);
                  }}
                  className="px-4 py-2.5 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT DOCUMENT TITLE & FILE */}
      {isEditDocOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Edit Document</h3>
              <button 
                onClick={() => {
                  setIsEditDocOpen(false);
                  setEditingDoc(null);
                }} 
                className="p-1 text-slate-400 hover:text-red-500 rounded-full transition-all"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditDocSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Document Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Visa Requirements Guide"
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none text-xs font-semibold text-slate-700 bg-slate-50"
                  value={editDocFormData.file_name}
                  onChange={(e) => setEditDocFormData(prev => ({ ...prev, file_name: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Replace File (Optional)</label>
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center cursor-pointer relative bg-slate-50/50 hover:border-red-500 transition-all">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,image/*"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        setEditDocFormData(prev => ({
                          ...prev,
                          newFile: file,
                          file_name: prev.file_name || file.name.substring(0, file.name.lastIndexOf('.')) || file.name
                        }));
                      }
                    }}
                  />
                  <div className="flex flex-col items-center gap-1.5">
                    <Upload size={18} className="text-red-600" />
                    <span className="text-[10px] font-bold text-slate-600 leading-tight">
                      {editDocFormData.newFile ? editDocFormData.newFile.name : "Choose file to replace current one"}
                    </span>
                    {editDocFormData.newFile && (
                      <span className="text-[8px] text-red-600 font-black uppercase">
                        {(editDocFormData.newFile.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditDocOpen(false);
                    setEditingDoc(null);
                  }}
                  className="px-4 py-2.5 text-xs text-slate-500 font-black uppercase tracking-wider hover:bg-slate-100 rounded-xl transition-all"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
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
