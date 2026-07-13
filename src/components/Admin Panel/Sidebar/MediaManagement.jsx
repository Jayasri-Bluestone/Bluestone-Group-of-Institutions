import React, { useState, useEffect, useCallback } from "react";
import { toast } from "react-hot-toast";
import {
  Upload, Filter, Image as ImageIcon, Video, FileText,
  Trash2, Search, Calendar, Folder, X, Plus, Pencil
} from "lucide-react";import { confirmToast } from "../../../utils/toastConfirm";import { API_BASE_URL_PORTAL } from "../../../apiConfig";
import LoadingScreen from "../Layout/LoadingScreen";

const MediaManagement = ({ user }) => {
  const [media, setMedia] = useState([]);
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterDomain, setFilterDomain] = useState("all");
  const [filterPeriod, setFilterPeriod] = useState("all");
  const [activeTab, setActiveTab] = useState("image"); // 'image', 'video', 'document'
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMedia, setEditingMedia] = useState(null);

  // Periods: Last 10 years + upcoming 2 years
  const currentYear = new Date().getFullYear();
  const periods = Array.from({ length: 13 }, (_, i) => {
    const start = currentYear - 10 + i;
    return `${start}-${start + 1}`;
  }).reverse();
  const monthOptions = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const fetchDomains = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/master/full-structure`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (res.ok) setDomains(await res.json());
    } catch (err) {
      console.error("Failed to fetch domains");
    }
  }, []);

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        domain: filterDomain,
        category: activeTab,
        period: filterPeriod
      });
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/media?${params.toString()}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (res.ok) setMedia(await res.json());
      else toast.error("Failed to fetch media");
    } catch (err) {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }, [filterDomain, activeTab, filterPeriod]);

  useEffect(() => {
    fetchDomains();
  }, [fetchDomains]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const handleDelete = async (id) => {
    const confirmed = await confirmToast("Do you really want to delete this media item?", "Delete");
    if (!confirmed) return;

    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/media/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (res.ok) {
        toast.success("Media deleted");
        fetchMedia();
      } else {
        toast.error("Failed to delete media");
      }
    } catch (err) {
      toast.error("Network error");
    }
  };

  const handleEdit = (item) => {
    setEditingMedia(item);
    setShowEditModal(true);
  };

  const periodOptions = [...new Set([...periods, ...media.map((m) => m.period_year).filter(Boolean)])];

  return (
    <div className="min-h-screen space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-3xl p-6 shadow-lg flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Folder size={20} className="text-white" />
            </div>
            <h1 className="text-xl font-black text-white uppercase tracking-wide">Media Gallery</h1>
          </div>
          <p className="text-indigo-200 text-sm font-medium pl-14">
            Manage images, videos, and documents across all domains
          </p>
        </div>
        <button
          onClick={() => setShowUploadModal(true)}
          className="bg-white text-indigo-700 px-5 py-2.5 rounded-xl font-black text-sm hover:bg-indigo-50 transition-all shadow-md flex items-center gap-2"
        >
          <Upload size={16} /> Upload Media
        </button>
      </div>

      {/* Filters and Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'image', label: 'Images', icon: ImageIcon },
            { id: 'video', label: 'Videos', icon: Video },
            { id: 'document', label: 'Documents', icon: FileText }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                activeTab === t.id ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <t.icon size={16} /> {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={filterDomain}
            onChange={(e) => setFilterDomain(e.target.value)}
            className="w-full md:w-48 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="all">All Domains</option>
            {domains.map(d => (
              <option key={d.id || d.name} value={d.name}>{d.name}</option>
            ))}
          </select>
          <select
            value={filterPeriod}
            onChange={(e) => setFilterPeriod(e.target.value)}
            className="w-full md:w-40 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="all">All Periods</option>
            {periodOptions.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Gallery Grid */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 min-h-[500px]">
        {loading ? (
          <LoadingScreen message="Loading Media..." fullPage={false} />
        ) : media.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <Filter size={48} className="text-slate-200 mb-4" />
            <h3 className="text-lg font-black text-slate-400">No Media Found</h3>
            <p className="text-slate-400 text-sm mt-1">Try adjusting your filters or upload new media.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {media.map(m => (
              <div key={m.id} className="group bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg transition-all relative">
                <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <button
                    onClick={() => handleEdit(m)}
                    className="p-1.5 bg-white/80 hover:bg-indigo-50 text-indigo-600 rounded-lg shadow-sm"
                    title="Edit Media"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(m.id)}
                    className="p-1.5 bg-white/80 hover:bg-red-50 text-red-500 rounded-lg shadow-sm"
                    title="Delete Media"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <a href={`${API_BASE_URL_PORTAL}/${m.file_path}`} target="_blank" rel="noopener noreferrer" className="block w-full h-40 bg-slate-200 relative overflow-hidden flex items-center justify-center">
                  {m.category === 'image' ? (
                    <img src={`${API_BASE_URL_PORTAL}/${m.file_path}`} alt={m.title} className="w-full h-full object-cover" />
                  ) : m.category === 'video' ? (
                    <>
                      <video className="w-full h-full object-cover">
                        <source src={`${API_BASE_URL_PORTAL}/${m.file_path}`} />
                      </video>
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <Video size={32} className="text-white/80" />
                      </div>
                    </>
                  ) : (
                    <FileText size={48} className="text-slate-400" />
                  )}
                </a>
                <div className="p-4">
                  <h4 className="font-bold text-slate-800 text-sm truncate" title={m.title || "Untitled"}>
                    {m.title || "Untitled"}
                  </h4>
                  <div className="flex items-center justify-between mt-2 gap-2">
                    <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md uppercase">
                      {m.domain_name}
                    </span>
                    <div className="flex flex-col items-end gap-1">
                      {m.period_year && (
                        <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                          <Calendar size={10} /> {m.period_year}
                        </span>
                      )}
                      {m.month && (
                        <span className="text-[10px] font-semibold text-slate-500">{m.month}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <UploadModal 
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        domains={domains}
        periods={periodOptions}
        months={monthOptions}
        onSaved={fetchMedia}
      />
      <EditMediaModal
        isOpen={showEditModal}
        mediaItem={editingMedia}
        onClose={() => {
          setShowEditModal(false);
          setEditingMedia(null);
        }}
        domains={domains}
        periods={periodOptions}
        months={monthOptions}
        onSaved={fetchMedia}
      />
    </div>
  );
};

const UploadModal = ({ isOpen, onClose, domains, periods, months, onSaved }) => {
  const [form, setForm] = useState({ domain: "", category: "image", period: periods[0] || "", customPeriod: "", month: "", title: "" });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm({ domain: "", category: "image", period: periods[0] || "", customPeriod: "", month: "", title: "" });
      setFile(null);
    }
  }, [isOpen, periods]);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!form.domain) return toast.error("Please select a domain");
    if (!file) return toast.error("Please select a file to upload");

    setSaving(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([k, v]) => payload.append(k, v));
      payload.append("file", file);

      const res = await fetch(`${API_BASE_URL_PORTAL}/api/media`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: payload
      });

      if (res.ok) {
        toast.success("Media uploaded successfully!");
        onSaved();
        onClose();
      } else {
        const err = await res.json();
        toast.error(err.msg || "Failed to upload");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[999] flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="font-black text-slate-800 flex items-center gap-2">
            <Upload size={18} className="text-indigo-600" /> Upload New Media
          </h3>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors">
            <X size={18} className="text-slate-500" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Domain</label>
            <select
              value={form.domain}
              onChange={e => setForm({ ...form, domain: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
            >
              <option value="">Select Domain</option>
              {domains.map(d => <option key={d.id || d.name} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Category</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
                <option value="document">Document</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Period</label>
              <select
                value={form.period}
                onChange={e => setForm({ ...form, period: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
              >
                <option value="">Select period</option>
                {periods.map(p => <option key={p} value={p}>{p}</option>)}
                <option value="custom">Custom</option>
              </select>
            </div>
          </div>
          {form.period === 'custom' && (
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Custom Period</label>
              <input
                type="text"
                placeholder="e.g. 2025-2026"
                value={form.customPeriod}
                onChange={e => setForm({ ...form, customPeriod: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Month (Optional)</label>
            <select
              value={form.month}
              onChange={e => setForm({ ...form, month: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
            >
              <option value="">Select month</option>
              {months.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Title (Optional)</label>
            <input
              type="text"
              placeholder="E.g., Annual Event 2024"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">File</label>
            <input
              type="file"
              onChange={e => {
                const f = e.target.files[0];
                if (!f) return;

                if (form.category === 'image' && f.size > 200 * 1024 * 1024) {
                  toast.error('Image too large for upload. Please choose a smaller file.');
                  e.target.value = '';
                  setFile(null);
                  return;
                }

                if (form.category !== 'image') {
                  const limits = { video: 200, document: 20 };
                  const maxMB = limits[form.category];
                  if (f.size > maxMB * 1024 * 1024) {
                    toast.error(`File too large! Max size for ${form.category}s is ${maxMB} MB.`);
                    e.target.value = '';
                    setFile(null);
                    return;
                  }
                }

                setFile(f);
              }}
              accept={form.category === 'image' ? "image/*" : form.category === 'video' ? "video/*" : ".pdf"}
              className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer border border-dashed border-slate-300 rounded-xl p-2"
            />
            <p className="text-[10px] text-slate-400 mt-1.5 font-medium">
              {form.category === 'image' && '📷 Images: JPG, PNG, WEBP, GIF — large files are auto-compressed before upload.'}
              {form.category === 'video' && '🎬 Videos: MP4, WEBM, MOV — Max 200 MB'}
              {form.category === 'document' && '📄 Documents: PDF only — Max 20 MB'}
            </p>
          </div>
        </div>
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-bold text-slate-600 hover:text-slate-800">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-sm disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? "Uploading..." : "Save Media"}
          </button>
        </div>
      </div>
    </div>
  );
};

const EditMediaModal = ({ isOpen, onClose, mediaItem, domains, periods, months, onSaved }) => {
  const [form, setForm] = useState({ domain: "", category: "image", period: "", customPeriod: "", month: "", title: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && mediaItem) {
      setForm({
        domain: mediaItem.domain_name || "",
        category: mediaItem.category || "image",
        period: mediaItem.period_year && periods.includes(mediaItem.period_year) ? mediaItem.period_year : (mediaItem.period_year ? 'custom' : ''),
        customPeriod: mediaItem.period_year && !periods.includes(mediaItem.period_year) ? mediaItem.period_year : "",
        month: mediaItem.month || "",
        title: mediaItem.title || ""
      });
    }
  }, [isOpen, mediaItem, periods]);

  if (!isOpen || !mediaItem) return null;

  const handleSave = async () => {
    if (!form.domain) return toast.error("Please select a domain");

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/media/${mediaItem.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(form)
      });

      if (res.ok) {
        toast.success("Media updated successfully!");
        onSaved();
        onClose();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to update media");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[999] flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="font-black text-slate-800 flex items-center gap-2">
            <Pencil size={18} className="text-indigo-600" /> Edit Media
          </h3>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors">
            <X size={18} className="text-slate-500" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Domain</label>
            <select
              value={form.domain}
              onChange={e => setForm({ ...form, domain: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
            >
              <option value="">Select Domain</option>
              {domains.map(d => <option key={d.id || d.name} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Category</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
                <option value="document">Document</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Period</label>
              <select
                value={form.period}
                onChange={e => setForm({ ...form, period: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
              >
                <option value="">Select period</option>
                {periods.map(p => <option key={p} value={p}>{p}</option>)}
                <option value="custom">Custom</option>
              </select>
            </div>
          </div>
          {form.period === 'custom' && (
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Custom Period</label>
              <input
                type="text"
                placeholder="e.g. 2025-2026"
                value={form.customPeriod}
                onChange={e => setForm({ ...form, customPeriod: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Month (Optional)</label>
            <select
              value={form.month}
              onChange={e => setForm({ ...form, month: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
            >
              <option value="">Select month</option>
              {months.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Title (Optional)</label>
            <input
              type="text"
              placeholder="E.g., Annual Event 2024"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-slate-50 focus:border-indigo-500 outline-none"
            />
          </div>
        </div>
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-bold text-slate-600 hover:text-slate-800">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-sm disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MediaManagement;
