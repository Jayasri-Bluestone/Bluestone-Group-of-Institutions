import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { toast } from "react-hot-toast";
import {
  Calendar,
  Send,
  Info,
  Bell,
  Edit,
  Trash2,
  Search,
  History,
  XCircle,
  RefreshCcw,
  Globe,
  Users,
  Check,
  ChevronDown
} from "lucide-react";
import { API_BASE_URL_PORTAL } from "../../../apiConfig";
import Pagination from "./Pagination";
import { exportToCsv } from "../../../utils/exportCsv";
import { RiDeleteBin4Fill } from "react-icons/ri";
import { BiExport } from "react-icons/bi";

const LiveFeedManager = ({ user }) => {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  // ✅ Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: null,
    confirmText: "Confirm",
    confirmColor: "bg-blue-600 hover:bg-blue-700"
  });

  // ✅ History Modal State
  const [historyModal, setHistoryModal] = useState({
    isOpen: false,
    loading: false,
    noteId: null,
    data: []
  });

  const fetchNotificationHistory = async (note) => {
    setHistoryModal({ isOpen: true, loading: true, noteId: note.id, data: [] });
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/notifications/${note.id}/history`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      const data = await res.json();
      setHistoryModal({ isOpen: true, loading: false, noteId: note.id, data });
    } catch {
      toast.error("Failed to load history");
      setHistoryModal((prev) => ({ ...prev, loading: false }));
    }
  };

   const [notifications, setNotifications] = useState([]);
   const [allDomains, setAllDomains] = useState([]);
   const [allUsers, setAllUsers] = useState([]);
   const [selectedDomains, setSelectedDomains] = useState([]);
   const [selectedUsers, setSelectedUsers] = useState([]);
   const [showDomainDropdown, setShowDomainDropdown] = useState(false);
   const [showUserDropdown, setShowUserDropdown] = useState(false);
   const [userSearchTerm, setUserSearchTerm] = useState("");
   const [agentCompanies, setAgentCompanies] = useState([]);
   const [companyFilter, setCompanyFilter] = useState("All");

   const domainDropdownRef = useRef(null);
   const userDropdownRef = useRef(null);

   // ✅ CLICK OUTSIDE TO CLOSE
   useEffect(() => {
     const handleClickOutside = (event) => {
       if (domainDropdownRef.current && !domainDropdownRef.current.contains(event.target)) {
         setShowDomainDropdown(false);
       }
       if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
         setShowUserDropdown(false);
       }
     };
     document.addEventListener("mousedown", handleClickOutside);
     return () => document.removeEventListener("mousedown", handleClickOutside);
   }, []);

    // ✅ FETCH COMPANIES
    useEffect(() => {
      const fetchCompanies = async () => {
        try {
          const res = await fetch(`${API_BASE_URL_PORTAL}/api/master/agent-companies`, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
          });
          if (res.ok) setAgentCompanies(await res.json());
        } catch (err) { console.error(err); }
      };
      fetchCompanies();
    }, []);

   // ✅ FILTERED USERS LOGIC
   const filteredUsersList = useMemo(() => {
     let list = allUsers;
     
     // 0. Filter by Company
     if (companyFilter !== "All") {
       list = list.filter(u => u.company_name === companyFilter);
     }
     
     // 1. Filter by Domain if any domains are selected
     if (selectedDomains.length > 0) {
       list = list.filter(u => {
         const userDom = String(u.domain || "").toLowerCase();
         return selectedDomains.some(d => {
           const targetDom = String(d || "").toLowerCase();
           // Match if user domain contains target domain or vice versa (e.g. "Overseas" vs "Bluestone Overseas")
           return userDom.includes(targetDom) || targetDom.includes(userDom);
         });
       });
     }

     // 2. Filter by Search Term
     if (userSearchTerm.trim()) {
       const q = userSearchTerm.toLowerCase();
       list = list.filter(u => 
         (u.name || "").toLowerCase().includes(q) || 
         (u.role || "").toLowerCase().includes(q) ||
         (u.domain || "").toLowerCase().includes(q)
       );
     }

     return list;
   }, [allUsers, selectedDomains, userSearchTerm, companyFilter]);

   // ✅ FETCH DOMAINS & USERS
   useEffect(() => {
     const fetchOptions = async () => {
       try {
         const [domainRes, userRes] = await Promise.all([
           fetch(`${API_BASE_URL_PORTAL}/api/master/full-structure`, {
             headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
           }),
           fetch(`${API_BASE_URL_PORTAL}/api/staff-directory`, {
             headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
           }),
         ]);
         if (domainRes.ok) setAllDomains(await domainRes.json());
         if (userRes.ok) setAllUsers(await userRes.json());
       } catch (err) {
         console.error("Fetch options error:", err);
       }
     };
     fetchOptions();
   }, []);
  const [tableLoading, setTableLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const AUTO_REFRESH_MS = 300000; // Updated from 30s to 5m to prevent DB exhaust

  // ✅ Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [selectedNotificationIds, setSelectedNotificationIds] = useState([]);

  // ✅ FETCH
  const fetchHistory = useCallback(async () => {
    setTableLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/notifications/all`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      const data = await res.json();
      if (Array.isArray(data)) setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setTableLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    const timer = setInterval(() => {
      fetchHistory();
    }, AUTO_REFRESH_MS);
    return () => clearInterval(timer);
  }, [fetchHistory]);

  // ✅ ADD / UPDATE
  const processSubmit = async () => {
    setLoading(true);

    const isEditing = !!editingId;
    const url = isEditing
      ? `${API_BASE_URL_PORTAL}/api/notifications/${editingId}`
      : `${API_BASE_URL_PORTAL}/api/notifications`;

    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ 
          date, 
          message, 
          target_domains: selectedDomains.join(","), 
          target_user_ids: selectedUsers.join(",") 
        }),
      });

      if (res.ok) {
        toast.success(isEditing ? "Updated" : "Added");
        resetForm();
        fetchHistory();
      }
    } catch {
      toast.error("Error");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setConfirmModal({
      isOpen: true,
      title: editingId ? "Update Broadcast" : "Add Broadcast",
      message: "Are you sure you want to proceed with this broadcast?",
      confirmText: "Yes, Proceed",
      confirmColor: "bg-black hover:bg-gray-800",
      onConfirm: () => {
        processSubmit();
      }
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setMessage("");
    setDate(new Date().toISOString().split("T")[0]);
    setSelectedDomains([]);
    setSelectedUsers([]);
  };

  const toggleDomain = (domainName) => {
    setSelectedDomains(prev => 
      prev.includes(domainName) ? prev.filter(d => d !== domainName) : [...prev, domainName]
    );
  };

  const toggleUser = (userId) => {
    setSelectedUsers(prev => 
      prev.includes(String(userId)) ? prev.filter(u => u !== String(userId)) : [...prev, String(userId)]
    );
  };

  // ✅ TOGGLE
  const processToggle = async (note) => {
    const newStatus = Number(note.is_active) === 1 ? 0 : 1;

    try {
      await fetch(
        `${API_BASE_URL_PORTAL}/api/notifications/${note.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({ is_active: newStatus }),
        }
      );

      setNotifications((prev) =>
        prev.map((n) =>
          n.id === note.id ? { ...n, is_active: newStatus } : n
        )
      );
      toast.success("Status updated");
    } catch {
      toast.error("Toggle failed");
    }
  };

  const confirmToggle = (note) => {
    const isActivating = Number(note.is_active) === 0;
    setConfirmModal({
      isOpen: true,
      title: "Change Status",
      message: `Are you sure you want to ${isActivating ? 'activate' : 'deactivate'} this broadcast?`,
      confirmText: "Yes, Change Status",
      confirmColor: "bg-blue-600 hover:bg-blue-700",
      onConfirm: () => {
        processToggle(note);
      }
    });
  };

  // ✅ DELETE
  const deleteNotificationById = async (id, options = {}) => {
    const { suppressRefresh = false } = options;
    try {
      await fetch(`${API_BASE_URL_PORTAL}/api/notifications/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!suppressRefresh) fetchHistory();
      return true;
    } catch {
      return false;
    }
  };

  const confirmBulkDelete = () => {
    if (selectedNotificationIds.length === 0) return;
    setConfirmModal({
      isOpen: true,
      title: "Delete Broadcasts",
      message: `Delete ${selectedNotificationIds.length} broadcast(s)? This action cannot be undone.`,
      confirmText: "Yes, Delete",
      confirmColor: "bg-red-600 hover:bg-red-700",
      onConfirm: async () => {
        const tid = toast.loading(`Deleting ${selectedNotificationIds.length} broadcast(s)...`);
        const results = await Promise.all(
          selectedNotificationIds.map((id) =>
            deleteNotificationById(id, { suppressRefresh: true })
          )
        );
        const failed = results.filter((ok) => !ok).length;
        if (failed > 0) {
          toast.error(`${failed} broadcast(s) failed to delete`, { id: tid });
        } else {
          toast.success("Selected broadcasts deleted", { id: tid });
        }
        setSelectedNotificationIds([]);
        fetchHistory();
      }
    });
  };

  const confirmDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Broadcast",
      message: "Are you sure you want to permanently delete this broadcast? This action cannot be undone.",
      confirmText: "Yes, Delete",
      confirmColor: "bg-red-600 hover:bg-red-700",
      onConfirm: async () => {
        const ok = await deleteNotificationById(id, { suppressRefresh: true });
        if (ok) {
          toast.success("Deleted successfully");
        } else {
          toast.error("Failed to delete");
        }
        fetchHistory();
      }
    });
  };

  const exportNotificationsCsv = async () => {
    const confirmed = await confirmToast("Export current table to CSV?", "Export");
    if (!confirmed) return;
    const columns = [
      { header: "Status", accessor: (n) => (Number(n.is_active) === 1 ? "Active" : "Inactive") },
      { header: "Date", accessor: (n) => (n.date ? new Date(n.date).toLocaleDateString("en-GB") : "") },
      { header: "Message", accessor: (n) => n.message || "" },
    ];
    await exportToCsv("broadcasts.csv", columns, currentData);
  };

  // ✅ FILTER
  const filteredData = notifications.filter((n) =>
    n.message.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // ✅ PAGINATION
  const indexOfLast = currentPage * rowsPerPage;
  const indexOfFirst = indexOfLast - rowsPerPage;
  const currentData = filteredData.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.max(Math.ceil(filteredData.length / rowsPerPage), 1);

  const visibleNotificationIds = useMemo(
    () => currentData.map((note) => note.id),
    [currentData]
  );
  const selectedNotificationSet = useMemo(
    () => new Set(selectedNotificationIds),
    [selectedNotificationIds]
  );
  const allVisibleSelected =
    visibleNotificationIds.length > 0 &&
    visibleNotificationIds.every((id) => selectedNotificationSet.has(id));

  useEffect(() => {
    setSelectedNotificationIds((prev) => {
      const next = prev.filter((id) => visibleNotificationIds.includes(id));
      if (next.length === prev.length && next.every((id, idx) => id === prev[idx])) {
        return prev;
      }
      return next;
    });
  }, [visibleNotificationIds]);

  const toggleSelectNotification = (id) => {
    setSelectedNotificationIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedNotificationIds((prev) =>
        prev.filter((id) => !selectedNotificationSet.has(id))
      );
      return;
    }
    setSelectedNotificationIds((prev) =>
      Array.from(new Set([...prev, ...visibleNotificationIds]))
    );
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, rowsPerPage]);

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-20">
      {/* HEADER & FORM CONTAINER */}
      <div className="bg-white p-8 rounded-[32px] shadow border relative z-[50]">
        <div className="flex items-center gap-4 mb-6">
          <div className="p-3 bg-blue-600 text-white rounded-2xl">
            <Bell size={24} />
          </div>
          <div>
            <h1 className="text-xl font-black">
              {editingId ? "Edit Broadcast" : "Broadcast Center"}
            </h1>
            <p className="text-sm text-gray-500">
              Manage live notifications
            </p>
          </div>
          {editingId && (
            <button
              onClick={resetForm}
              className="ml-auto text-red-500 text-xs flex gap-1"
            >
              <XCircle size={14} /> Cancel
            </button>
          )}
        </div>

        {/* FORM */}
        <form
          onSubmit={handleSubmit}
          className="grid md:grid-cols-2 gap-6"
        >
          <div>
            <label className="text-xs font-bold flex gap-2">
              <Calendar size={14} /> Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full p-3 border rounded-xl mt-2"
            />
          </div>

          <div>
            <label className="text-xs font-bold">Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3 border rounded-xl mt-2"
              required
            />
          </div>

             {/* ✅ COMPANY FILTER (NEW) */}
             <div className="mb-4">
               <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Filter Users by Company</label>
               <select 
                 value={companyFilter}
                 onChange={(e) => {
                   setCompanyFilter(e.target.value);
                   setSelectedUsers([]); // Reset selection when company changes
                 }}
                 className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20"
               >
                 <option value="All">All Agent Companies</option>
                 {agentCompanies.map(c => (
                   <option key={c} value={c}>{c}</option>
                 ))}
               </select>
             </div>

          {/* TARGETING OPTIONS */}
          <div className="relative" ref={domainDropdownRef}>
            <label className="text-xs font-bold flex gap-2 items-center">
              <Globe size={14} /> Target Domains (Optional)
            </label>
            <div 
              onClick={() => {
                setShowDomainDropdown(!showDomainDropdown);
                setShowUserDropdown(false);
              }}
              className={`w-full p-3 border rounded-xl mt-2 cursor-pointer bg-white flex justify-between items-center transition-all ${showDomainDropdown ? 'ring-2 ring-blue-500/20 border-blue-500' : 'hover:border-gray-400'}`}
            >
              <span className="text-sm text-gray-600 truncate font-medium">
                {selectedDomains.length === 0 ? "All Domains" : `${selectedDomains.length} Domains selected`}
              </span>
              <ChevronDown size={16} className={`text-gray-400 transition-transform duration-200 ${showDomainDropdown ? 'rotate-180 text-blue-500' : ''}`} />
            </div>
            {showDomainDropdown && (
              <div className="absolute z-[110] w-full mt-1 bg-white border rounded-xl shadow-2xl max-h-60 overflow-y-auto p-2 animate-in fade-in slide-in-from-top-1 duration-200">
                <div 
                  onClick={() => setSelectedDomains([])}
                  className={`p-2.5 rounded-lg cursor-pointer text-sm font-bold border-b mb-2 flex items-center justify-between transition-colors ${selectedDomains.length === 0 ? 'bg-blue-50 text-blue-600' : 'hover:bg-gray-50 text-gray-700'}`}
                >
                  <span>Reset to All (Global)</span>
                  {selectedDomains.length === 0 && <Check size={16} />}
                </div>
                {allDomains.map(d => {
                  const isSelected = selectedDomains.includes(d.name);
                  return (
                    <div 
                      key={d.id}
                      onClick={() => toggleDomain(d.name)}
                      className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer text-sm mb-1 transition-all ${isSelected ? 'bg-blue-50 text-blue-700 font-semibold' : 'hover:bg-gray-50 text-gray-600'}`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${isSelected ? 'bg-blue-500' : 'bg-transparent'}`} />
                        <span>{d.name}</span>
                      </div>
                      {isSelected && <Check size={16} className="text-blue-600" />}
                    </div>
                  );
                })}
              </div>
            )}
            <div className="flex flex-wrap gap-1 mt-2">
              {selectedDomains.map(d => (
                <span key={d} className="text-[10px] bg-blue-50 text-blue-600 px-2 py-1 rounded-full border border-blue-100 flex items-center gap-1.5 font-bold">
                  {d} <XCircle size={12} className="cursor-pointer hover:text-red-500" onClick={() => toggleDomain(d)} />
                </span>
              ))}
            </div>
          </div>

          <div className="relative" ref={userDropdownRef}>
            <label className="text-xs font-bold flex gap-2 items-center">
              <Users size={14} /> Target Users (Optional)
            </label>
            <div 
              onClick={() => {
                setShowUserDropdown(!showUserDropdown);
                setShowDomainDropdown(false);
              }}
              className={`w-full p-3 border rounded-xl mt-2 cursor-pointer bg-white flex justify-between items-center transition-all ${showUserDropdown ? 'ring-2 ring-purple-500/20 border-purple-500' : 'hover:border-gray-400'}`}
            >
              <span className="text-sm text-gray-600 truncate font-medium">
                {selectedUsers.length === 0 ? "All Users" : `${selectedUsers.length} Users selected`}
              </span>
              <ChevronDown size={16} className={`text-gray-400 transition-transform duration-200 ${showUserDropdown ? 'rotate-180 text-purple-500' : ''}`} />
            </div>
            {showUserDropdown && (
              <div className="absolute z-[110] w-full mt-1 bg-white border rounded-xl shadow-2xl max-h-80 overflow-hidden flex flex-col p-2 animate-in fade-in slide-in-from-top-1 duration-200">
                <div className="p-2 border-b mb-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                    <input 
                      type="text"
                      placeholder="Search users..."
                      value={userSearchTerm}
                      onChange={(e) => setUserSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all bg-gray-50 focus:bg-white"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                  <div 
                    onClick={() => setSelectedUsers([])}
                    className={`p-2.5 rounded-lg cursor-pointer text-sm font-bold border-b mb-1 flex items-center justify-between transition-colors ${selectedUsers.length === 0 ? 'bg-purple-50 text-purple-600' : 'hover:bg-gray-50 text-gray-700'}`}
                  >
                    <span>Reset to All</span>
                    {selectedUsers.length === 0 && <Check size={16} />}
                  </div>
                  {filteredUsersList.length === 0 ? (
                    <div className="p-8 text-center text-xs text-gray-400 italic">No users found for selected domains</div>
                  ) : (
                    filteredUsersList.map(u => {
                      const isSelected = selectedUsers.includes(String(u.id));
                      return (
                        <div 
                          key={u.id}
                          onClick={() => toggleUser(u.id)}
                          className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer text-sm mb-0.5 transition-all ${isSelected ? 'bg-purple-50 text-purple-700 font-semibold' : 'hover:bg-gray-50 text-gray-600'}`}
                        >
                          <div className="flex flex-col">
                            <span className="font-medium text-slate-800">{u.name}</span>
                            <span className="text-[10px] text-gray-400">{u.role} • {u.domain}</span>
                          </div>
                          {isSelected && <Check size={16} className="text-purple-600" />}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-1 mt-2">
              {selectedUsers.map(uid => {
                const u = allUsers.find(x => String(x.id) === String(uid));
                return (
                  <span key={uid} className="text-[10px] bg-purple-50 text-purple-600 px-2 py-1 rounded-full border border-purple-100 flex items-center gap-1.5 font-bold">
                    {u?.name || uid} <XCircle size={12} className="cursor-pointer hover:text-red-500" onClick={() => toggleUser(uid)} />
                  </span>
                );
              })}
            </div>
          </div>

          <button className="col-span-2 bg-black text-white py-3 rounded-xl font-bold">
            {loading ? "Saving..." : editingId ? "Update" : "Submit"}
          </button>
        </form>
      </div>

      {/* TABLE CONTAINER */}
      <div className="bg-white rounded-[32px] shadow border overflow-hidden relative z-0">
        <div className="p-6 flex justify-between items-center border-b">
          <div className="flex gap-2 items-center">
            <History size={18} />
            <h3 className="font-bold">Recent Broadcasts</h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={confirmBulkDelete}
              disabled={selectedNotificationIds.length === 0}
              className="px-1 py-1 rounded-lg text-lg font-bold uppercase bg-red-600 text-white disabled:opacity-50"
              title="Delete selected broadcasts"
            >
              <RiDeleteBin4Fill/>
              {/* ({selectedNotificationIds.length}) */}
            </button>
            <button
              type="button"
              onClick={exportNotificationsCsv}
              className="px-1 py-1 rounded-lg text-lg font-bold uppercase bg-slate-900 text-white"
              title="Export CSV"
            >
<BiExport/>
            </button>
            <button
              onClick={fetchHistory}
              className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
              title="Refresh Table"
            >
              <RefreshCcw size={14} className={tableLoading ? "animate-spin" : ""} />
            </button>
            <input
              placeholder="Search..."
              className="border px-3 py-1 rounded-lg text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div>
          <table className="w-full text-left text-sm whitespace-normal">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                <th className="p-4 border-r border-slate-100">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    aria-label="Select all broadcasts"
                  />
                </th>
                <th className="p-4 border-r border-slate-100">Status</th>
                <th className="p-4 border-r border-slate-100">Date</th>
                <th className="p-4 border-r border-slate-100">Target</th>
                <th className="p-4 border-r border-slate-100">Message</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>

          <tbody>
            {currentData.map((note) => {
              const isActive = Number(note.is_active) === 1;

              return (
                <tr key={note.id} className="group hover:bg-slate-50 transition-colors">
                  <td className="p-4 border-r border-slate-50 align-top">
                    <input
                      type="checkbox"
                      checked={selectedNotificationSet.has(note.id)}
                      onChange={() => toggleSelectNotification(note.id)}
                      aria-label={`Select broadcast ${note.id}`}
                    />
                  </td>
                  <td className="p-4 border-r border-slate-50 align-top">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-2 h-2 rounded-full ${
                          isActive ? "bg-green-500" : "bg-red-500"
                        }`}
                      />

                      <button
                        onClick={() => confirmToggle(note)}
                        className={`w-10 h-5 rounded-full p-1 transition-colors ${
                          isActive ? "bg-green-500" : "bg-red-500"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 bg-white rounded-full transition-transform ${
                            isActive
                              ? "translate-x-5"
                              : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  </td>

                  <td className="p-4 text-xs font-bold text-slate-600 border-r border-slate-50 align-top">
                    {new Date(note.date).toLocaleDateString("en-GB")}
                  </td>

                  <td className="p-4 text-[10px] text-slate-500 border-r border-slate-50 align-top max-w-[150px]">
                    {(!note.target_domains && !note.target_user_ids) ? (
                      <span className="text-gray-400 font-bold uppercase tracking-widest">Global</span>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {note.target_domains && (
                          <div className="flex flex-wrap gap-1">
                            <span className="font-bold text-[8px] uppercase text-gray-400 w-full">Domains:</span>
                            {note.target_domains.split(",").map(d => (
                              <span key={d} className="bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-100">{d}</span>
                            ))}
                          </div>
                        )}
                        {note.target_user_ids && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            <span className="font-bold text-[8px] uppercase text-gray-400 w-full">Users:</span>
                            {note.target_user_ids.split(",").map(uid => {
                              const u = allUsers.find(x => String(x.id) === String(uid));
                              return (
                                <span key={uid} className="bg-purple-50 text-purple-600 px-1.5 py-0.5 rounded border border-purple-100">{u?.name || uid}</span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="p-4 text-xs font-medium text-slate-700 border-r border-slate-50 align-top leading-relaxed break-words">
                    {note.message}
                  </td>

                  <td className="p-4 text-center align-top">
                    <div className="flex gap-2 justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => fetchNotificationHistory(note)}
                        className="p-1.5 bg-amber-50 rounded-lg text-amber-600 hover:bg-amber-100 transition-colors"
                        title="View History"
                      >
                        <History size={16} />
                      </button>

                      <button
                        onClick={() => {
                          setEditingId(note.id);
                          setMessage(note.message);
                          setDate(note.date.split("T")[0]);
                          setSelectedDomains(note.target_domains ? note.target_domains.split(",") : []);
                          setSelectedUsers(note.target_user_ids ? note.target_user_ids.split(",") : []);
                        }}
                        className="p-1.5 bg-blue-50 rounded-lg text-blue-600 hover:bg-blue-100 transition-colors"
                        title="Edit Broadcast"
                      >
                        <Edit size={16} />
                      </button>

                      <button
                        onClick={() => confirmDelete(note.id)}
                        className="p-1.5 bg-red-50 rounded-lg text-red-600 hover:bg-red-100 transition-colors"
                        title="Delete Broadcast"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>

        <Pagination
          stats={{ currentPage, totalPages }}
          onPageChange={setCurrentPage}
          pageSize={rowsPerPage}
          pageSizeValue={rowsPerPage}
          onPageSizeChange={(size) => {
            setRowsPerPage(Number(size));
            setCurrentPage(1);
          }}
          pageSizeOptions={[5, 10, 20, 50]}
        />
      </div>

      {/* CONFIRMATION MODAL */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[1000] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold text-slate-800 mb-2">
              {confirmModal.title}
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              {confirmModal.message}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setConfirmModal({ ...confirmModal, isOpen: false });
                  if (confirmModal.onConfirm) confirmModal.onConfirm();
                }}
                className={`px-4 py-2 text-sm font-bold text-white rounded-lg transition-colors ${confirmModal.confirmColor}`}
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HISTORY MODAL */}
      {historyModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[1000] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <History className="text-blue-600" size={24} /> Broadcast History
              </h2>
              <button
                onClick={() => setHistoryModal({ ...historyModal, isOpen: false })}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <XCircle size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2">
              {historyModal.loading ? (
                <div className="flex justify-center p-10"><RefreshCcw className="animate-spin text-slate-400" /></div>
              ) : historyModal.data.length === 0 ? (
                <div className="text-center p-10 text-slate-500">No history found for this broadcast.</div>
              ) : (
                <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
                  {historyModal.data.map((log) => (
                    <div key={log.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white bg-slate-200 text-slate-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
                           <History size={14} />
                        </div>
                        <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                            <div className="flex justify-between items-start mb-1">
                                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded">{log.action_type}</span>
                                <time className="text-xs text-slate-400">{new Date(log.changed_at).toLocaleString()}</time>
                            </div>
                            <div className="text-sm font-semibold text-slate-700 mt-2">By: {log.changed_by}</div>
                            {log.action_type === 'UPDATED' && (
                                <div className="mt-2 text-xs text-slate-600 bg-slate-50 p-2 rounded-lg break-words">
                                    <div className="line-through text-slate-400 mb-1">{log.old_message}</div>
                                    <div className="text-green-600">{log.new_message}</div>
                                </div>
                            )}
                            {log.action_type === 'STATUS_TOGGLED' && (
                                <div className="mt-2 text-xs text-slate-600">
                                    Status changed to: <span className="font-bold">{Number(log.new_is_active) === 1 ? 'Active' : 'Inactive'}</span>
                                </div>
                            )}
                        </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveFeedManager;
