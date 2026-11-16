import React, { useEffect, useMemo, useState, useRef } from "react";
import { useQueryClient } from '@tanstack/react-query';
import { formatToLocalDateTime } from '../../../utils/timeUtils';
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Search, RefreshCcw, History, Edit, X, Eye, Trash2, DeleteIcon, ChevronUp, ChevronDown, Mail, PenTool, CheckCircle2, FileText, UploadCloud, Send } from "lucide-react";
import Pagination from "../Layout/Pagination";
import LoadingScreen from "../Layout/LoadingScreen";
import { API_BASE_URL_PORTAL } from "../../../apiConfig";
import { confirmToast } from "../../../utils/toastConfirm";
import { exportToExcel } from "../../../utils/exportExcel";
import { RiDeleteBin4Fill } from "react-icons/ri";
import { FaFileExcel } from "react-icons/fa6";
import { BiExport } from "react-icons/bi";
import { motion, AnimatePresence } from "framer-motion";
import SourceSelect from "../../common/SourceSelect";
import { STATIC_SOURCES } from "../../../utils/sourceConstants";

const viewConfig = {
  "all-enquiry": { apiView: "all", title: "All Enquiries", forcedStatus: "New" },
  "lead-status": { apiView: "all", title: "All Confirmed Leads Status", forcedStatus: "Follow Up" },
  "waiting-confirmation": { apiView: "all", title: "Waiting for Confirmation", forcedStatus: "Waiting for Confirmation" },
  pendings: { apiView: "all", title: "Waiting for Confirmation", forcedStatus: "Waiting for Confirmation" },
  "payment-status": { apiView: "payment", title: "All Enrolled Status" },
  "dropped-leads": { apiView: "all", title: "All Dropped Leads", forcedStatus: "Dropped" },
  "invalid-enquiries": { apiView: "invalid", title: "All Not Interested Enquiries", forcedStatus: "Not Interested,Invalid" },
};

const BGILeads = ({ user }) => {
  const queryClient = useQueryClient();
  const getTier = (u) => {
    if (u?.tier) return u.tier;
    const r = u?.role || '';
    if (["Main Admin", "MD", "GM", "Super Admin"].includes(r)) return "SUPER_ADMIN";
    if (["TL", "Coordinator", "Head", "Admin"].includes(r)) return "ADMIN";
    return "STAFF";
  };
  const tier = getTier(user);
  const isSuperAdmin = tier === "SUPER_ADMIN";
  const isStaffTier = tier === "STAFF";
  const isAgent = user?.user_type === 'AGENT' || String(user?.role || '').toLowerCase().includes('agent');

  const { view = "all-enquiry" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [domains, setDomains] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [masterData, setMasterData] = useState([]);
  const [data, setData] = useState({ leads: [], total: 0, page: 1, totalPages: 1 });
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [remarksHistory, setRemarksHistory] = useState([]);
  const [historyCandidate, setHistoryCandidate] = useState("");
  const [remarksHistoryModal, setRemarksHistoryModal] = useState({ show: false, leadId: null, candidateName: "" });
  const [leadRemarksList, setLeadRemarksList] = useState([]);
  const [loadingRemarksHistory, setLoadingRemarksHistory] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ show: false, ids: [], title: "" });
  const [deleteRemark, setDeleteRemark] = useState("");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const [bulkAssignStaff, setBulkAssignStaff] = useState("");
  const hasFocusedLeadRef = useRef(false);
  const hasAppliedFocusRef = useRef(null);
  const prevFiltersRef = useRef({});

  const [activeSubModal, setActiveSubModal] = useState(null); // 'update_remarks' or 'compose_mail' or null
  const [remarksText, setRemarksText] = useState("");
  const [isSavingSubModal, setIsSavingSubModal] = useState(false);

  // Composer States
  const [composerDraft, setComposerDraft] = useState({
    subject: "",
    description: "",
    includeCandidateBCC: true,
    recipientUserIds: [],
    systemRecipientIds: [],
    agentRecipientIds: [],
    primarySystemEmailId: "",
    attachment: null,
    attachmentName: "",
    attachmentType: ""
  });
  const [composerStaff, setComposerStaff] = useState([]);
  const [composerSystemEmails, setComposerSystemEmails] = useState([]);
  const [composerAgentEmails, setComposerAgentEmails] = useState([]);
  const [loadingComposerData, setLoadingComposerData] = useState(false);

  const toggleSystemRecipient = (id) => {
    const idNum = Number(id);
    setComposerDraft(prev => {
      const list = prev.systemRecipientIds || [];
      const exists = list.includes(idNum);
      return {
        ...prev,
        systemRecipientIds: exists ? list.filter(x => x !== idNum) : [...list, idNum]
      };
    });
  };

  const toggleAgentRecipient = (id) => {
    const idNum = Number(id);
    setComposerDraft(prev => {
      const list = prev.agentRecipientIds || [];
      const exists = list.includes(idNum);
      return {
        ...prev,
        agentRecipientIds: exists ? list.filter(x => x !== idNum) : [...list, idNum]
      };
    });
  };

  const toggleRecipient = (staffId) => {
    const idNum = Number(staffId);
    setComposerDraft(prev => {
      const list = prev.recipientUserIds || [];
      const exists = list.includes(idNum);
      return {
        ...prev,
        recipientUserIds: exists ? list.filter(x => x !== idNum) : [...list, idNum]
      };
    });
  };

  const openComposeMail = async (lead) => {
    setComposerDraft({
      subject: "",
      description: "",
      includeCandidateBCC: true,
      recipientUserIds: [],
      systemRecipientIds: [],
      agentRecipientIds: [],
      primarySystemEmailId: "",
      attachment: null,
      attachmentName: "",
      attachmentType: ""
    });
    setComposerStaff([]);
    setComposerSystemEmails([]);
    setComposerAgentEmails([]);
    setActiveSubModal('compose_mail');
    setLoadingComposerData(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      // 1. Fetch domain staff
      const staffRes = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${lead.id}/domain-staff`, { headers });
      if (staffRes.ok) {
        const staff = await staffRes.json();
        setComposerStaff(Array.isArray(staff) ? staff : []);

        // Pre-populate with current user if they are in the list
        if (user?.id && staff.some(s => Number(s.id) === Number(user.id))) {
          setComposerDraft(prev => ({ ...prev, recipientUserIds: [Number(user.id)] }));
        }
      }

      // 2. Fetch managed system emails
      const sysRes = await fetch(`${API_BASE_URL_PORTAL}/api/master/system-emails`, { headers });
      if (sysRes.ok) {
        const sys = await sysRes.json();
        setComposerSystemEmails(Array.isArray(sys) ? sys.filter(e => Number(e.is_active) === 1) : []);
      }

      // 3. Fetch agent emails if company_name matches
      if (lead.company_name && !['-', 'Bluestone', 'BGOI', 'Bluestone Group of Institutions'].includes(lead.company_name)) {
        const agentRes = await fetch(`${API_BASE_URL_PORTAL}/api/agent-mail?company_name=${encodeURIComponent(lead.company_name)}`, { headers });
        if (agentRes.ok) {
          const agents = await agentRes.json();
          setComposerAgentEmails(Array.isArray(agents) ? agents : []);
        }
      }
    } catch (err) {
      console.error("Error loading composer data:", err);
      toast.error("Failed to load recipient contacts");
    } finally {
      setLoadingComposerData(false);
    }
  };

  const handleUpdateRemarksSubmit = async (leadId) => {
    if (!remarksText.trim()) {
      toast.error("Please enter remark text.");
      return;
    }
    setIsSavingSubModal(true);
    const tid = toast.loading("Saving remarks...");
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/remarks`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ leadId: Number(leadId), remarks: remarksText })
      });
      if (res.ok) {
        toast.success("Remarks updated successfully!", { id: tid });

        // Update remarks in lead row inside table state
        setData(prev => ({
          ...prev,
          leads: prev.leads.map(l => l.id === leadId ? { ...l, remarks: remarksText } : l)
        }));

        setActiveSubModal(null);
        fetchLeadRemarksHistory(leadId, remarksHistoryModal.candidateName);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || "Failed to update remarks", { id: tid });
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error. Failed to save remarks.", { id: tid });
    } finally {
      setIsSavingSubModal(false);
    }
  };

  const handleComposerSendMail = async (lead, sendMail = true) => {
    if (!composerDraft.subject.trim() || !composerDraft.description.trim()) {
      toast.error("Subject and Description are required");
      return;
    }
    setIsSavingSubModal(true);
    const label = sendMail ? "Saving & sending mail..." : "Saving message...";
    const tid = toast.loading(label);
    try {
      const token = localStorage.getItem('token');
      const payload = {
        ref_id: lead.id,
        subject: composerDraft.subject,
        description: composerDraft.description,
        recipientUserIds: composerDraft.recipientUserIds,
        systemRecipientIds: composerDraft.systemRecipientIds,
        agentRecipientIds: composerDraft.agentRecipientIds,
        primaryRecipientId: composerDraft.primarySystemEmailId,
        includeCandidateBCC: composerDraft.includeCandidateBCC,
        attachment_base64: composerDraft.attachment,
        attachment_name: composerDraft.attachmentName,
        attachment_type: composerDraft.attachmentType,
        send_mail: sendMail
      };
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${lead.id}/remark-messages/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success(sendMail ? "Mail sent successfully!" : "Remarks message saved locally!", { id: tid });
        setActiveSubModal(null);
        fetchLeadRemarksHistory(lead.id, remarksHistoryModal.candidateName);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.msg || errData.error || "Failed to save/send message", { id: tid });
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error. Failed to save/send.", { id: tid });
    } finally {
      setIsSavingSubModal(false);
    }
  };

  const [search, setSearch] = useState("");
  const [domain, setDomain] = useState(() => {
    try {
      const qp = new URLSearchParams(window.location.search);
      return qp.get("domain") || "All";
    } catch (e) {
      return "All";
    }
  });
  const [status, setStatus] = useState(() => {
    try {
      const qp = new URLSearchParams(window.location.search);
      return qp.get("status") || "All";
    } catch (e) {
      return "All";
    }
  });
  const [paymentStatus, setPaymentStatus] = useState("All");
  const [assignedTo, setAssignedTo] = useState(() => {
    try {
      const qp = new URLSearchParams(window.location.search);
      return qp.get("assignedTo") || "All";
    } catch (e) {
      return "All";
    }
  });
  const [todayOnly, setTodayOnly] = useState(() => {
    try {
      const qp = new URLSearchParams(window.location.search);
      return qp.get("today") === "1";
    } catch (e) {
      return false;
    }
  });
  const [drillDate, setDrillDate] = useState(() => {
    try {
      const qp = new URLSearchParams(window.location.search);
      return qp.get("date");
    } catch (e) {
      return null;
    }
  });
  const [drillStartDate, setDrillStartDate] = useState(() => {
    try {
      const qp = new URLSearchParams(window.location.search);
      return qp.get("startDate");
    } catch (e) {
      return null;
    }
  });
  const [drillEndDate, setDrillEndDate] = useState(() => {
    try {
      const qp = new URLSearchParams(window.location.search);
      return qp.get("endDate");
    } catch (e) {
      return null;
    }
  });
  const invalidReason = "All";
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [pageSize, setPageSize] = useState(10);
  const [companyFilter, setCompanyFilter] = useState('All');
  const [sourceType, setSourceType] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [availableSources, setAvailableSources] = useState([]);
  const [isCustomFilter, setIsCustomFilter] = useState(false);

  const otherSources = useMemo(() => {
    const staticLower = new Set(STATIC_SOURCES.map(s => s.toLowerCase()));
    return (availableSources || [])
      .map(s => String(s).trim())
      .filter(s => s && !staticLower.has(s.toLowerCase()));
  }, [availableSources]);
  const [agentCompanies, setAgentCompanies] = useState([]);
  const AUTO_REFRESH_MS = 300000; // Updated from 30s to 5m to prevent DB exhaust

  const getDomainSlug = (name = "") => {
    const mapping = {
      "IAS Academy": "ias",
      Techpark: "techpark",
      Overseas: "overseas",
      Placements: "placements",
      "Language Hub": "languages",
      "Elite Sports": "sports",
      Preschool: "preschool",
      Startup: "startup",
    };
    return mapping[name] || name.toLowerCase().replace(/\s+/g, "-");
  };

  const goToLeadDetails = (lead) => {
    const slug = getDomainSlug(lead.domain || "");
    navigate(`/portal/domain/${slug}/lead/${lead.id}`);
  };

  const resolvedView = useMemo(() => viewConfig[view] || viewConfig["all-enquiry"], [view]);

  useEffect(() => {
    if (!viewConfig[view]) navigate("/portal/bgi/all-enquiry", { replace: true });
  }, [view, navigate]);

  useEffect(() => {
    const qp = new URLSearchParams(location.search);
    const statusQ = qp.get("status");
    const domainQ = qp.get("domain");
    const todayQ = qp.get("today");
    const staffQ = qp.get("assignedTo");
    const dateQ = qp.get("date");
    const startQ = qp.get("startDate");
    const endQ = qp.get("endDate");

    // Reset filters to defaults when query params are absent.
    setStatus(statusQ || "All");
    setDomain(domainQ || "All");
    setTodayOnly(todayQ === "1");
    setAssignedTo(staffQ || "All");
    setDrillDate(dateQ);
    setDrillStartDate(startQ);
    setDrillEndDate(endQ);

    if (resolvedView.apiView === "pending") setPaymentStatus("All");
  }, [location.search, resolvedView.apiView]);

  useEffect(() => {
    setPageSize(10);
  }, [view, resolvedView.apiView]);

  useEffect(() => {
    const fetchDomains = async () => {
      try {
        const res = await fetch(`${API_BASE_URL_PORTAL}/api/master/full-structure`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (res.ok) {
          const json = await res.json();
          const allDomains = Array.isArray(json) ? json : [];

          const tier = getTier(user);
          const isSuperAdmin = tier === 'SUPER_ADMIN';
          const isAdminTier = tier === "ADMIN" || isSuperAdmin;
          const userDomainsList = (user?.domain || '').split(',').map(d => d.trim().toLowerCase()).filter(Boolean);

          let filteredMaster = allDomains;
          if (!isSuperAdmin) {
            filteredMaster = allDomains.filter(d =>
              userDomainsList.includes(d.name.toLowerCase())
            );
          }

          setDomains(filteredMaster.map((d) => d.name));
          setMasterData(filteredMaster);

          // If admin has specific domains, default to 'All' to aggregate,
          // or pick first one if they specifically want a single view.
          // The search/filter logic handles 'All' by showing everything in masterData/domains list.
        }
      } catch {
        setDomains([]);
        setMasterData([]);
      }
    };
    fetchDomains();
  }, [user]);

  useEffect(() => {
    const fetchAgentCompanies = async () => {
      try {
        const res = await fetch(`${API_BASE_URL_PORTAL}/api/master/agent-companies`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (res.ok) {
          const json = await res.json();
          setAgentCompanies(json || []);
        }
      } catch (err) {
        console.error("Failed to fetch agent companies", err);
      }
    };
    fetchAgentCompanies();
  }, []);

  useEffect(() => {
    const fetchSources = async () => {
      try {
        const res = await fetch(`${API_BASE_URL_PORTAL}/api/master/sources`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (res.ok) {
          const json = await res.json();
          setAvailableSources(json || []);
        }
      } catch (err) {
        console.error("Failed to fetch sources", err);
      }
    };
    fetchSources();
  }, []);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const domainParam = domain && domain !== 'All'
          ? `domain=${encodeURIComponent(domain)}`
          : '';
        const companyParam = companyFilter !== 'All'
          ? `${domainParam ? '&' : ''}company_name=${encodeURIComponent(companyFilter)}`
          : '';

        const sourceParam = sourceType !== 'All'
          ? `${(domainParam || companyParam) ? '&' : ''}source_type=${encodeURIComponent(sourceType)}`
          : '';

        const queryStr = (domainParam || companyParam || sourceParam) ? `?${domainParam}${companyParam}${sourceParam}` : '';
        const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };

        const [staffRes, tlRes] = await Promise.all([
          fetch(`${API_BASE_URL_PORTAL}/api/staff-list${queryStr}`, { headers }),
          fetch(`${API_BASE_URL_PORTAL}/api/tl-list${queryStr}`, { headers })
        ]);

        let combined = [];
        if (staffRes.ok) {
          const staff = await staffRes.json();
          combined = [...combined, ...staff];
        }
        if (tlRes.ok) {
          const tls = await tlRes.json();
          combined = [...combined, ...tls];
        }

        // Filter out self and ensure unique IDs
        const unique = Array.from(new Map(combined.map(u => [u.id, u])).values())
          .filter(u => u.id !== user.id);

        setStaffList(unique);
      } catch {
        setStaffList([]);
      }
    };
    fetchUsers();
  }, [domain, companyFilter, sourceType, user.id]); // re-fetch whenever the domain, company filter or source type changes

  const fetchLeads = async (pageParam = null, limitParam = null) => {

        const customFetch = async (url, fetchOptions) => {
            const queryKey = ['fetchCacheBGI', url];
            const data = await queryClient.fetchQuery({
                queryKey,
                queryFn: async () => {
                    const r = await fetch(url, fetchOptions);
                    const status = r.status;
                    const ok = r.ok;
                    const json = await r.json().catch(() => ({}));
                    return { status, ok, json };
                },
                staleTime: 5 * 60 * 1000,
            });
            return {
                status: data.status,
                ok: data.ok,
                json: async () => data.json
            };
        };

    setLoading(true);
    try {
      const currentFilters = {
        view,
        domain,
        sourceType,
        companyFilter,
        sourceFilter,
        paymentStatus,
        assignedTo,
        todayOnly,
        drillDate,
        drillStartDate,
        drillEndDate,
        pageSize
      };

      const isFirstLoad = !prevFiltersRef.current.view;
      let filterChanged = false;
      if (!isFirstLoad) {
        for (const key of Object.keys(currentFilters)) {
          if (prevFiltersRef.current[key] !== currentFilters[key]) {
            filterChanged = true;
            break;
          }
        }
      }
      prevFiltersRef.current = currentFilters;

      const savedPageKey = `bgi_leads_page_${view}`;
      const savedLimitKey = `bgi_leads_pageSize_${view}`;

      const savedPage = Number(sessionStorage.getItem(savedPageKey)) || 1;
      
      let page = pageParam !== null ? pageParam : savedPage;
      let limit = limitParam !== null ? limitParam : Number(pageSize) || 10;

      if (filterChanged && pageParam === null) {
        page = 1;
      }

      sessionStorage.setItem(savedPageKey, String(page));
      sessionStorage.setItem(savedLimitKey, String(limit));

      const isWaitingView = resolvedView.forcedStatus === "Waiting for Confirmation";
      if (isWaitingView) {
        const params = new URLSearchParams();
        params.set("view", "all");
        params.set("page", "1");
        params.set("limit", "5000");
        params.set("search", "");
        params.set("domain", domain);
        params.set("status", "All");
        params.set("payment_status", "All");
        params.set("invalid_reason", invalidReason);
        params.set("assigned_to", assignedTo);
        params.set("sort_by", sortBy);
        params.set("sort_order", sortOrder);

        if (todayOnly) params.set("today", "1");
        if (drillDate) params.set("date", drillDate);
        if (drillStartDate) params.set("startDate", drillStartDate);
        if (drillEndDate) params.set("endDate", drillEndDate);
        if (companyFilter !== "All") params.set("company_name", companyFilter);
        if (sourceType !== "All") params.set("source_type", sourceType);
        if (sourceFilter !== "All") params.set("source", sourceFilter);

        const allRes = await customFetch(`${API_BASE_URL_PORTAL}/api/bgi/leads?${params.toString()}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (!allRes.ok) {
          setData({ leads: [], total: 0, page: 1, totalPages: 1 });
          return;
        }

        const allJson = await allRes.json();
        let rows = allJson.leads || [];

        // Filtering for Waiting Status is done on the client as it's a derived state
        rows = rows.filter((lead) => {
          const st = String(lead.status || "").trim().toLowerCase();
          const knownNonWaiting = ["new", "follow up", "enrolled", "not interested", "invalid", "dropped"];
          return st.includes("waiting") || !knownNonWaiting.includes(st);
        });

        const q = String(search || "").trim().toLowerCase();
        if (q) {
          rows = rows.filter((lead) => {
            const name = String(lead.student_name || "").toLowerCase();
            const email = String(lead.email || "").toLowerCase();
            const phone = String(lead.phone || "");
            const leadCode = String(lead.lead_code || "").toLowerCase();
            const id = String(lead.id || "");
            const leadDomain = String(lead.domain || "").toLowerCase();
            return (
              name.includes(q) ||
              email.includes(q) ||
              phone.includes(q) ||
              leadCode.includes(q) ||
              id.includes(q) ||
              leadDomain.includes(q)
            );
          });
        }

        const toComparable = (lead, key) => {
          if (key === "created_at") return new Date(lead.created_at || 0).getTime();
          if (key === "total_fees" || key === "paid_amount") return Number(lead[key] || 0);
          return String(lead[key] || "").toLowerCase();
        };
        rows = [...rows].sort((a, b) => {
          const av = toComparable(a, sortBy);
          const bv = toComparable(b, sortBy);
          if (av < bv) return sortOrder === "asc" ? -1 : 1;
          if (av > bv) return sortOrder === "asc" ? 1 : -1;
          return 0;
        });

        const total = rows.length;
        const safeLimit = Math.max(Number(limit) || 10, 1);
        const totalPages = Math.max(Math.ceil(total / safeLimit), 1);
        const safePage = Math.min(Math.max(Number(page) || 1, 1), totalPages);
        const start = (safePage - 1) * safeLimit;
        const pagedRows = rows.slice(start, start + safeLimit);

        setData({
          leads: pagedRows,
          total,
          page: safePage,
          totalPages,
        });
        sessionStorage.setItem(`bgi_leads_page_${view}`, String(safePage));
        return;
      }

      if (resolvedView.apiView === "pending") {
        const params = new URLSearchParams();
        params.set("view", "all");
        params.set("page", "1");
        params.set("limit", "5000");
        params.set("search", "");
        params.set("domain", domain);
        params.set("status", "All");
        params.set("payment_status", "All");
        params.set("invalid_reason", invalidReason);
        params.set("assigned_to", assignedTo);
        params.set("sort_by", sortBy);
        params.set("sort_order", sortOrder);

        if (todayOnly) params.set("today", "1");
        if (drillDate) params.set("date", drillDate);
        if (drillStartDate) params.set("startDate", drillStartDate);
        if (drillEndDate) params.set("endDate", drillEndDate);
        if (companyFilter !== "All") params.set("company_name", companyFilter);
        if (sourceType !== "All") params.set("source_type", sourceType);
        if (sourceFilter !== "All") params.set("source", sourceFilter);

        const allRes = await customFetch(`${API_BASE_URL_PORTAL}/api/bgi/leads?${params.toString()}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (!allRes.ok) {
          setData({ leads: [], total: 0, page: 1, totalPages: 1 });
          return;
        }

        const allJson = await allRes.json();
        const allRows = allJson.leads || [];

        // Pending = all enquiries except Follow Up, Enrolled, and Closed.
        let rows = allRows.filter((lead) => {
          const st = String(lead.status || "").trim().toLowerCase();
          return st !== "follow up" && st !== "enrolled" && st !== "not interested" && st !== "invalid" && st !== "dropped";
        });
        const q = String(search || "").trim().toLowerCase();
        if (q) {
          rows = rows.filter((lead) => {
            const name = String(lead.student_name || "").toLowerCase();
            const email = String(lead.email || "").toLowerCase();
            const phone = String(lead.phone || "");
            const leadCode = String(lead.lead_code || "").toLowerCase();
            const id = String(lead.id || "");
            const leadDomain = String(lead.domain || "").toLowerCase();
            const remarks = String(lead.remarks || "").toLowerCase();
            const source = String(lead.source || "").toLowerCase();
            return (
              name.includes(q) ||
              email.includes(q) ||
              phone.includes(q) ||
              leadCode.includes(q) ||
              id.includes(q) ||
              leadDomain.includes(q) ||
              remarks.includes(q) ||
              source.includes(q)
            );
          });
        }

        const toComparable = (lead, key) => {
          if (key === "created_at") return new Date(lead.created_at || 0).getTime();
          if (key === "total_fees" || key === "paid_amount") return Number(lead[key] || 0);
          return String(lead[key] || "").toLowerCase();
        };
        rows = [...rows].sort((a, b) => {
          const av = toComparable(a, sortBy);
          const bv = toComparable(b, sortBy);
          if (av < bv) return sortOrder === "asc" ? -1 : 1;
          if (av > bv) return sortOrder === "asc" ? 1 : -1;
          return 0;
        });

        const total = rows.length;
        const safeLimit = Math.max(Number(limit) || 10, 1);
        const totalPages = Math.max(Math.ceil(total / safeLimit), 1);
        const safePage = Math.min(Math.max(Number(page) || 1, 1), totalPages);
        const start = (safePage - 1) * safeLimit;
        const pagedRows = rows.slice(start, start + safeLimit);

        setData({
          leads: pagedRows,
          total,
          page: safePage,
          totalPages,
        });
        sessionStorage.setItem(`bgi_leads_page_${view}`, String(safePage));
        return;
      }

      const effectivePaymentStatus =
        resolvedView.apiView === "payment" && paymentStatus === "Pending payment" ? "All" : paymentStatus;
      const effectiveStatus = resolvedView.forcedStatus || status;

      const params = new URLSearchParams();
      params.set("view", resolvedView.apiView);
      params.set("page", String(page));
      params.set("limit", String(limit));
      params.set("search", search || "");
      params.set("domain", domain || "All");
      params.set("status", effectiveStatus || "All");
      params.set("payment_status", effectivePaymentStatus || "All");
      params.set("invalid_reason", invalidReason || "All");
      params.set("assigned_to", assignedTo || "All");
      params.set("source", resolvedView.source || "All");
      params.set("sort_by", sortBy);
      params.set("sort_order", sortOrder);

      if (todayOnly) params.set("today", "1");
      if (drillDate) params.set("date", drillDate);
      if (drillStartDate) params.set("startDate", drillStartDate);
      if (drillEndDate) params.set("endDate", drillEndDate);
      if (companyFilter !== "All") params.set("company_name", companyFilter);
      if (sourceType !== "All") params.set("source_type", sourceType);
      if (sourceFilter !== "All") params.set("source", sourceFilter);

      const res = await customFetch(`${API_BASE_URL_PORTAL}/api/bgi/leads?${params.toString()}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!res.ok) {
        setData({ leads: [], total: 0, page: 1, totalPages: 1 });
        return;
      }
      const json = await res.json();
      const fetchedPage = json.page || page;
      setData({
        leads: json.leads || [],
        total: json.total || 0,
        page: fetchedPage,
        totalPages: json.totalPages || 1,
      });
      sessionStorage.setItem(`bgi_leads_page_${view}`, String(fetchedPage));
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (leadId, newStatus, leadName = "") => {
    const confirmed = await confirmToast(
      `Move ${leadName ? `"${leadName}" ` : ""}to ${newStatus}?`,
      "Move"
    );
    if (!confirmed) return;

    const tid = toast.loading("Updating status...");
    try {
      if (newStatus === "Enrolled") {
        const lead = data.leads.find(l => l.id === leadId);
        const ps = (lead?.payment_status || "").toLowerCase();
        if (ps === "pending payment" || ps === "") {
          toast.error("Update payment status", { id: tid });
          return;
        }
      }

      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ leadId, status: newStatus }),
      });
      if (!res.ok) {
        toast.error("Failed to update status", { id: tid });
        return;
      }
      toast.success(`Moved to ${newStatus}`, { id: tid });
      queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => fetchLeads(data.page || 1, pageSize)));
    } catch {
      toast.error("Failed to update status", { id: tid });
    }
  };

  const assignLead = async (leadId, staffId, staffName) => {
    const tid = toast.loading("Assigning lead...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/assign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ leadId, staffId, staffName }),
      });
      if (!res.ok) {
        toast.error("Assignment failed", { id: tid });
        return;
      }
      toast.success(`Assigned to ${staffName || "staff"}`, { id: tid });
      queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => fetchLeads(data.page || 1, pageSize)));
    } catch {
      toast.error("Assignment failed", { id: tid });
    }
  };

  const bulkAssignLeads = async () => {
    if (selectedLeadIds.length === 0) return;
    if (!bulkAssignStaff) {
      toast.error("Please select a staff member");
      return;
    }

    const selectedStaff = staffList.find((s) => s.id.toString() === bulkAssignStaff) ||
      (bulkAssignStaff === user.id.toString() ? { id: user.id, name: user.name } : null);

    const confirmed = await confirmToast(
      `Assign ${selectedLeadIds.length} lead(s) to ${selectedStaff?.name || "selected staff"}?`,
      "Assign"
    );
    if (!confirmed) return;

    const tid = toast.loading(`Assigning ${selectedLeadIds.length} lead(s)...`);
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/bulk-assign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          leadIds: selectedLeadIds,
          staffId: bulkAssignStaff,
          staffName: selectedStaff?.name,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.msg || "Bulk assignment failed", { id: tid });
        return;
      }

      toast.success(`${selectedLeadIds.length} leads assigned`, { id: tid });
      setSelectedLeadIds([]);
      setBulkAssignStaff("");
      queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => fetchLeads(data.page || 1, pageSize)));
    } catch {
      toast.error("Bulk assignment failed", { id: tid });
    }
  };

  const deleteLead = async (id, name) => {
    setDeleteRemark("");
    setDeleteModal({ show: true, ids: [id], title: `Delete "${name}"?` });
  };

  const deleteLeadById = async (id, options = {}) => {
    const { skipConfirm = false, suppressRefresh = false, suppressToast = false, remarks = null } = options;
    if (!skipConfirm) {
      // This is now handled by DeleteRemarkModal
      return false;
    }

    const tid = suppressToast ? null : toast.loading("Deleting lead...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ remarks })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (!suppressToast) toast.error(err.message || err.msg || "Delete failed", { id: tid });
        return false;
      }
      if (!suppressToast) toast.success("Lead deleted successfully", { id: tid });
      if (!suppressRefresh) queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => fetchLeads(data.page || 1, pageSize)));
      return true;
    } catch {
      if (!suppressToast) toast.error("Delete failed", { id: tid });
      return false;
    }
  };

  const confirmDeleteWithRemark = async () => {
    if (!deleteRemark.trim()) {
      toast.error("Please provide a reason for deletion");
      return;
    }

    const { ids } = deleteModal;
    const tid = toast.loading(`Deleting ${ids.length} record(s)...`);

    try {
      const results = await Promise.all(
        ids.map(id => deleteLeadById(id, {
          skipConfirm: true,
          suppressRefresh: true,
          suppressToast: true,
          remarks: deleteRemark
        }))
      );

      const failed = results.filter(ok => !ok).length;
      if (failed > 0) {
        toast.error(`${failed} record(s) failed to delete`, { id: tid });
      } else {
        toast.success(`${ids.length} record(s) deleted successfully`, { id: tid });
      }

      setDeleteModal({ show: false, ids: [], title: "" });
      setDeleteRemark("");
      setSelectedLeadIds([]);
      queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => fetchLeads(data.page || 1, pageSize)));
    } catch (err) {
      toast.error("An error occurred during deletion", { id: tid });
    }
  };

  const fetchLeadHistory = async (leadId, candidateName) => {
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/history/leads/${leadId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!res.ok) {
        setRemarksHistory([]);
        toast.error(`History API error (${res.status})`);
        return;
      }
      setRemarksHistory(await res.json());
      setHistoryCandidate(candidateName);
      setShowHistoryModal(true);
    } catch {
      toast.error("Failed to load history");
    }
  };

  const fetchLeadRemarksHistory = async (leadId, candidateName) => {
    setLoadingRemarksHistory(true);
    setRemarksHistoryModal({ show: true, leadId, candidateName });
    setLeadRemarksList([]);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      const [historyRes, messagesRes] = await Promise.all([
        fetch(`${API_BASE_URL_PORTAL}/api/history/leads/${leadId}`, { headers }),
        fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/remark-messages`, { headers })
      ]);
      let mergedRemarks = [];
      if (historyRes.ok) {
        const history = await historyRes.json();
        const remarkEdits = (history || [])
          .filter(h => String(h.field_name || "").toLowerCase() === "remarks")
          .map(h => ({
            date: h.changed_at || h.created_at,
            text: h.new_value || "-",
            author: h.changed_by || "Staff",
            type: "Edit"
          }));
        mergedRemarks = [...mergedRemarks, ...remarkEdits];
      }
      if (messagesRes.ok) {
        const messages = await messagesRes.json();
        const remarkMsgs = (messages || []).map(m => ({
          date: m.created_at,
          text: m.subject ? `[${m.subject}] ${m.description || ""}` : (m.description || "-"),
          author: m.created_by || "Staff",
          type: "Message"
        }));
        mergedRemarks = [...mergedRemarks, ...remarkMsgs];
      }
      mergedRemarks.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setLeadRemarksList(mergedRemarks);
    } catch (err) {
      console.error("Failed to fetch lead remarks history:", err);
      toast.error("Failed to load remarks history");
    } finally {
      setLoadingRemarksHistory(false);
    }
  };

  const handleEditLead = (lead) => {
    const parts = (lead.student_name || "").split(' ');
    const fName = parts[0] || "";
    const lName = parts.slice(1).join(' ');
    setSelectedLead({ ...lead, editFirstName: fName, editLastName: lName });
    setIsEditModalOpen(true);
  };

  const saveLeadEdit = async () => {
    if (!selectedLead?.id) return;
    const tid = toast.loading("Saving lead changes...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${selectedLead.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(selectedLead),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || err.msg || "Failed to update lead details", { id: tid });
        return;
      }

      toast.success("Lead updated", { id: tid });
      setIsEditModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => fetchLeads(data.page || 1, pageSize)));
    } catch {
      toast.error("Failed to update lead details", { id: tid });
    }
  };

  useEffect(() => {
    fetchLeads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedView.apiView, pageSize, domain, sourceType, sourceFilter, companyFilter, paymentStatus, assignedTo, todayOnly, drillDate, drillStartDate, drillEndDate]);

  useEffect(() => {
    const timer = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => fetchLeads(data.page || 1, pageSize)));
    }, AUTO_REFRESH_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.page, pageSize, resolvedView.apiView]);

  useEffect(() => {
    const flid = location.state?.focusLeadId;
    if (!flid || hasFocusedLeadRef.current || data.leads.length === 0) return;

    const match = data.leads.find((l) => Number(l.id) === Number(flid));
    if (match) {
      hasFocusedLeadRef.current = true;
      setTimeout(() => {
        const el = document.getElementById(`lead-row-${flid}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 300);
    }
  }, [data.leads, location.state?.focusLeadId]);

  useEffect(() => {
    const focusLeadCode = location.state?.focusLeadCode;
    if (focusLeadCode && hasAppliedFocusRef.current !== focusLeadCode) {
      setSearch(String(focusLeadCode));
      hasAppliedFocusRef.current = focusLeadCode;
    }
  }, [location.state?.focusLeadCode]);

  const visibleLeadIds = useMemo(() => data.leads.map((lead) => lead.id), [data.leads]);
  const selectedLeadSet = useMemo(() => new Set(selectedLeadIds), [selectedLeadIds]);
  const allVisibleSelected =
    visibleLeadIds.length > 0 && visibleLeadIds.every((id) => selectedLeadSet.has(id));

  useEffect(() => {
    setSelectedLeadIds((prev) => prev.filter((id) => visibleLeadIds.includes(id)));
  }, [visibleLeadIds]);

  const toggleSelectLead = (id) => {
    setSelectedLeadIds((prev) => (
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    ));
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedLeadIds((prev) => prev.filter((id) => !selectedLeadSet.has(id)));
      return;
    }
    setSelectedLeadIds((prev) => Array.from(new Set([...prev, ...visibleLeadIds])));
  };

  const bulkDeleteLeads = async () => {
    if (selectedLeadIds.length === 0) return;
    setDeleteRemark("");
    setDeleteModal({
      show: true,
      ids: selectedLeadIds,
      title: `Bulk Delete ${selectedLeadIds.length} enquiries?`
    });
  };

  const exportLeadsExcel = async () => {
    const confirmed = await confirmToast("Export current table to Excel?", "Export");
    if (!confirmed) return;
    const columns = [
      { header: "Lead ID", accessor: (l) => l.id },
      { header: "Lead Code", accessor: (l) => l.lead_code || "" },
      { header: "Candidate", accessor: (l) => l.student_name || "" },
      { header: "Email", accessor: (l) => l.email || "" },
      { header: "Phone", accessor: (l) => l.phone || "" },
      { header: "Domain", accessor: (l) => l.domain || "" },
      { header: "Category", accessor: (l) => l.category || "" },
      { header: "Interest", accessor: (l) => l.interested_in || "" },
      { header: "Assigned To", accessor: (l) => l.assigned_to_name || l.assigned_to || "" },
      { header: "Remarks", accessor: (l) => l.latest_remark_subject || l.remarks || "" },
      { header: "Date", accessor: (l) => (l.created_at ? new Date(l.created_at).toLocaleDateString("en-GB") : "") },
      { header: "Status", accessor: (l) => l.status || "" },
    ];

    // Report Excel Export to Security Endpoint
    try {
      await fetch(`${API_BASE_URL_PORTAL}/api/security/log-violation`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          actionType: "Excel Data Export (BGI Leads Dashboard)",
          details: `User exported multiple domain leads from BGI Leads Dashboard (${data.leads?.length || 0} leads total).`
        }),
      });
    } catch (err) {
      console.error("Failed to log export security violation:", err);
    }

    await exportToExcel("bgi-leads.xlsx", columns, data.leads);
  };

  const SortHeader = ({ label, sortKey, className = "" }) => {
    const isActive = sortBy === sortKey;
    return (
      <th
        className={`px-4 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100/50 transition-colors ${className}`}
        onClick={() => {
          if (isActive) {
            setSortOrder(sortOrder === "asc" ? "desc" : "asc");
          } else {
            setSortBy(sortKey);
            setSortOrder("desc");
          }
          fetchLeads(1, pageSize);
        }}
      >
        <div className="flex items-center gap-1.5 justify-start">
          {label}
          <div className="flex flex-col -gap-1">
            <ChevronUp size={10} className={isActive && sortOrder === "asc" ? "text-blue-600" : "text-slate-300"} />
            <ChevronDown size={10} className={isActive && sortOrder === "desc" ? "text-blue-600" : "text-slate-300"} />
          </div>
        </div>
      </th>
    );
  };

  if (loading && data.leads.length === 0) {
    return <LoadingScreen message="Loading BGI leads..." fullPage={false} />;
  }

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <h2 className="text-2xl font-black text-slate-800 leading-none">{resolvedView.title}</h2>
        <p className="text-[10px] mt-1 font-bold uppercase tracking-widest text-slate-400">
          {isAgent && user?.company_name ? user.company_name : "Bluestone Group of Institutions"} - All Domains
        </p>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative lg:col-span-2">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search anything..."
            className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 ring-blue-500/20"
          />
        </div>

        <select value={domain} onChange={(e) => setDomain(e.target.value)} className="border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white">
          <option value="All">{['Main Admin', 'MD', 'GM', 'Super Admin'].includes(user?.role) || user?.tier === 'SUPER_ADMIN' ? 'All Domains' : 'All Assigned Domains'}</option>
          {domains.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        {isSuperAdmin && (
          <select
            value={sourceType}
            onChange={(e) => {
              setSourceType(e.target.value);
              if (e.target.value !== 'Agent') setCompanyFilter('All');
            }}
            className="border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white uppercase font-bold"
          >
            <option value="All">All Sources</option>
            <option value="Own">Own</option>
            <option value="Agent">Agent</option>
            <option value="Franchise">Franchise</option>
          </select>
        )}

        {isSuperAdmin && sourceType === 'Agent' && (
          <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)} className="border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white animate-in fade-in slide-in-from-left-2 duration-300">
            <option value="All">All Companies</option>
            {agentCompanies.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}

        <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="border border-slate-200 rounded-lg text-sm px-3 py-2">
          <option value="All">{resolvedView.apiView === "payment" ? "All Enrolled" : "All Payment"}</option>
          <option value="Advance payment">Advance payment</option>
          <option value="Partial Payment">Partial Payment</option>
          <option value="Full payment">Full payment</option>
          <option value="No Fee">No Fee</option>
          <option value="Pending payment">Pending payment</option>
        </select>

        <div className="flex flex-col gap-1">
          <select
            value={
              sourceFilter === 'All'
                ? 'All'
                : STATIC_SOURCES.includes(sourceFilter)
                ? sourceFilter
                : isCustomFilter || (sourceFilter && sourceFilter !== 'All')
                ? '__CUSTOM__'
                : 'All'
            }
            onChange={(e) => {
              const val = e.target.value;
              if (val === '__CUSTOM__') {
                setIsCustomFilter(true);
                if (sourceFilter === 'All' || STATIC_SOURCES.includes(sourceFilter)) {
                  setSourceFilter('');
                }
              } else {
                setIsCustomFilter(false);
                setSourceFilter(val);
              }
            }}
            className="border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white cursor-pointer"
          >
            <option value="All">All Sources</option>
            {STATIC_SOURCES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
            <option value="__CUSTOM__">Custom Source</option>
          </select>
          {isCustomFilter && (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={sourceFilter === 'All' ? '' : sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value || 'All')}
                placeholder="Type custom source..."
                className="w-full bg-white border border-blue-400 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 outline-none focus:ring-2 ring-blue-500/20"
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  setIsCustomFilter(false);
                  setSourceFilter('All');
                }}
                className="px-2 py-1 text-[10px] font-bold text-slate-500 hover:text-red-500 bg-slate-100 hover:bg-red-50 rounded-lg border border-slate-200"
                title="Clear custom filter"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        <select
          value={assignedTo}
          onChange={(e) => setAssignedTo(e.target.value)}
          className="border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
        >
          <option value="All">All Assigned To</option>
          <option value={user?.id}>{user?.name} (Self)</option>
          {staffList.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <div className="flex gap-2 lg:col-span-1">
          <input
            type="date"
            value={drillStartDate || ''}
            onChange={(e) => setDrillStartDate(e.target.value || null)}
            className="w-1/2 border border-slate-200 rounded-lg text-sm px-2 py-2 bg-white"
            title="Start Date"
          />
          <input
            type="date"
            value={drillEndDate || ''}
            onChange={(e) => setDrillEndDate(e.target.value || null)}
            className="w-1/2 border border-slate-200 rounded-lg text-sm px-2 py-2 bg-white"
            title="End Date"
          />
        </div>

        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="border border-slate-200 rounded-lg text-sm px-3 py-2">
          <option value="created_at">Sort: Date</option>
          <option value="student_name">Sort: Name</option>
          <option value="domain">Sort: Domain</option>
          <option value="status">Sort: Status</option>
          <option value="payment_status">Sort: Payment</option>
          <option value="total_fees">Sort: Fees</option>
          <option value="paid_amount">Sort: Paid Amount</option>
        </select>
        <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="border border-slate-200 rounded-lg text-sm px-3 py-2">
          <option value="desc">Order: Desc</option>
          <option value="asc">Order: Asc</option>
        </select>
        <button
          type="button"
          onClick={() => fetchLeads(1, pageSize)}
          className="bg-blue-600 text-white rounded-lg text-sm px-3 py-2 font-bold hover:bg-blue-700"
        >
          Search
        </button>
        {/* <button
          type="button"
          onClick={() => {
            setSearch("");
            setDomain("All");
            setStatus("All");
            setPaymentStatus("All");
            setSortBy("created_at");
            setSortOrder("desc");
            setTodayOnly(false);
            fetchLeads(1, pageSize);
          }}
          className="bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm px-3 py-2 font-bold hover:bg-red-100"
        >
          Reset
        </button> */}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-3 border-b bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => queryClient.invalidateQueries({ queryKey: ['fetchCacheBGI'] }).then(() => fetchLeads(data.page || 1, pageSize)))}
              className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
              title="Refresh Table"
            >
              <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
            </button>
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Showing {data.leads?.length || 0} of {data.total} Leads</div>
          </div>
          <div className="flex items-center gap-2">
            {isSuperAdmin && (
              <button
                type="button"
                onClick={bulkDeleteLeads}
                disabled={selectedLeadIds.length === 0}
                className="px-1.5 py-1.5 rounded-lg text-lg font-bold uppercase bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
                title="Delete selected leads"
              >
                <RiDeleteBin4Fill />
              </button>
            )}

            {selectedLeadIds.length > 0 && !isStaffTier && (
              <div className="flex items-center gap-1 bg-blue-50 p-1 rounded-lg border border-blue-100 animate-in fade-in slide-in-from-left-2 duration-200">
                <select
                  value={bulkAssignStaff}
                  onChange={(e) => setBulkAssignStaff(e.target.value)}
                  className="text-[10px] font-bold bg-white border border-slate-200 rounded px-2 py-1.5 outline-none focus:ring-2 ring-blue-500/20 w-32"
                >
                  <option value="">Assign To...</option>
                  <option value={user.id}>{user.name} (Self)</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <button
                  onClick={bulkAssignLeads}
                  disabled={!bulkAssignStaff}
                  className="bg-blue-600 text-white text-[10px] font-black uppercase px-3 py-1.5 rounded hover:bg-blue-700 disabled:opacity-50 transition-all flex items-center gap-1"
                >
                  Assign
                </button>
              </div>
            )}
            {(user?.can_export_copy === 1 || user?.can_export_copy === true) && (
              <button
                type="button"
                onClick={exportLeadsExcel}
                className="p-1.5 rounded-lg text-lg font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                title="Export Excel"
              >
                <BiExport />
              </button>
            )}
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase">
              <span>Show</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  const newSize = Number(e.target.value);
                  setPageSize(newSize);
                  sessionStorage.setItem(`bgi_leads_pageSize_${view}`, String(newSize));
                }}
                className="border border-slate-200 rounded px-2 py-1"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={5000}>Show All</option>
              </select>
            </div>
          </div>
        </div>

        <div className={`overflow-x-auto ${data.leads.length > 10 ? 'max-h-[70vh] overflow-y-auto' : ''}`}>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
              <tr className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                <th className="p-2.5 border-r border-slate-100">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    aria-label="Select all leads"
                  />
                </th>
                <SortHeader label="Candidate" sortKey="student_name" className="border-r border-slate-100 !p-2.5 text-[10px]" />
                <th className="p-2.5 border-r border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-wider">Phone</th>
                <SortHeader label="Domain" sortKey="domain" className="border-r border-slate-100 !p-2.5 text-[10px]" />
                <th className="p-2.5 border-r border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-wider">Category</th>
                <SortHeader label="Interest" sortKey="interested_in" className="border-r border-slate-100 !p-2.5 text-[10px]" />

                <SortHeader label="Source" sortKey="source" className="border-r border-slate-100 !p-2.5 text-[10px]" />
                <th className="p-2.5 border-r border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-wider">Remarks</th>
                <th className="p-2.5 border-r border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-wider">{isStaffTier ? 'Assigned By' : 'Assigned To'}</th>
                <SortHeader label="Date & Time" sortKey="created_at" className="border-r border-slate-100 !p-2.5 text-[10px]" />
                <SortHeader label="Status" sortKey="status" className="border-r border-slate-100 !p-2.5 text-[10px]" />
                <th className="p-2.5 text-center text-[10px] font-black text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.leads.length > 0 ? data.leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50">
                  <td className="p-2.5 border-r border-slate-50">
                    <input
                      type="checkbox"
                      checked={selectedLeadSet.has(lead.id)}
                      onChange={() => toggleSelectLead(lead.id)}
                      aria-label={`Select lead ${lead.student_name}`}
                    />
                  </td>
                  <td className="p-2.5 border-r border-slate-50">
                    <p className="font-bold text-slate-800 text-[12px] whitespace-normal break-words leading-tight">
                      {lead.student_name} {lead.last_name || ''}
                    </p>
                    <p className="text-[10px] text-slate-400 whitespace-normal break-words mt-0.5">{lead.lead_code || `#${lead.id}`} - {lead.domain}</p>
                    {lead.passport_number && (
                      <p className="text-[10px] text-blue-600 font-bold whitespace-normal break-words mt-0.5">Passport: {lead.passport_number}</p>
                    )}
                  </td>
                  <td className="p-2.5 text-[11px] font-medium text-slate-600 border-r border-slate-50 whitespace-normal">{lead.phone}</td>
                  <td className="p-2.5 text-[11px] font-medium text-slate-600 border-r border-slate-50 whitespace-normal break-words leading-tight">{lead.domain}</td>
                  <td className="p-2.5 text-[11px] font-bold text-slate-700 border-r border-slate-50 whitespace-normal break-words leading-tight">{lead.category || "-"}</td>
                  <td className="p-2.5 text-[11px] font-bold text-blue-700 border-r border-slate-50 whitespace-normal break-words leading-tight">{lead.interested_in || "-"}</td>

                  <td className="p-2.5 text-[11px] font-bold text-slate-600 border-r border-slate-50 whitespace-normal break-words leading-tight">{lead.source || "-"}</td>
                  <td
                    className="p-2.5 border-r border-slate-50 min-w-[150px] cursor-pointer group"
                    onClick={() => fetchLeadRemarksHistory(lead.id, lead.student_name)}
                  >
                    <p className="text-[11px] text-slate-600 whitespace-normal break-words leading-tight line-clamp-2 group-hover:text-blue-600 transition-colors" title="Click to view full remarks history">
                      {lead.latest_remark_subject || lead.remarks || "-"}
                    </p>
                  </td>

                  <td className="p-2.5 border-r border-slate-50">
                    {isStaffTier ? (
                      <div className="flex items-center gap-1.5">
                        <div className={`w-1.5 h-1.5 rounded-full ${lead.assigned_by === user.id ? 'bg-emerald-400' : 'bg-blue-400'}`}></div>
                        <span className="text-[11px] font-bold text-slate-700 leading-tight">
                          {lead.assigned_by === user.id ? 'Self' : (lead.assigned_by_name || "System")}
                        </span>
                      </div>
                    ) : (
                      <select
                        className="text-[11px] font-bold bg-white border border-slate-200 rounded px-1.5 py-0.5 outline-none focus:ring-2 ring-blue-500/20 w-fit"
                        value={lead.assigned_to || ""}
                        onChange={(e) => {
                          const selectedStaff = e.target.value === user.id.toString()
                            ? { id: user.id, name: user.name }
                            : staffList.find((s) => s.id.toString() === e.target.value);
                          assignLead(lead.id, e.target.value, selectedStaff?.name);
                        }}
                      >
                        <option value="">Select Staff</option>
                        <option value={user.id}>{user.name} (Self)</option>
                        {staffList.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="p-2.5 text-[10px] font-bold text-slate-500 border-r border-slate-50 leading-tight">
                    {formatToLocalDateTime(lead.created_at)}
                  </td>
                  <td className="p-2.5 text-xs border-r border-slate-50">
                    <div className="flex flex-col gap-1.5">
                      <select
                        value={lead.status || "New"}
                        onChange={(e) => updateStatus(lead.id, e.target.value, lead.student_name)}
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded border border-transparent outline-none cursor-pointer w-fit ${getStatusStyle(lead.status)}`}
                      >
                        <option value="New">New</option>
                        <option value="Follow Up">Confirmed Leads</option>
                        <option value="Waiting for Confirmation">Waiting for Confirmation</option>
                        <option value="Enrolled">Enrolled</option>
                        <option value="Dropped">Dropped</option>
                        <option value="Not Interested">Not Interested</option>
                      </select>
                      <p className="text-[10px] text-slate-500 whitespace-normal break-all leading-tight">{lead.email || "-"}</p>
                    </div>
                  </td>
                  <td className="p-2.5 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => goToLeadDetails(lead)}
                        className="p-1.5 text-blue-600 hover:bg-blue-100 rounded transition-colors border border-blue-100"
                        title="View Details"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        onClick={() => fetchLeadHistory(lead.id, lead.student_name)}
                        className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded transition-colors border border-indigo-100"
                        title="View History"
                      >
                        <History size={15} />
                      </button>
                      {isSuperAdmin && (
                        <>
                          <button
                            onClick={() => handleEditLead(lead)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-100 rounded transition-colors border border-emerald-100"
                            title="Edit Lead"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            onClick={() => deleteLead(lead.id, lead.student_name)}
                            className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-colors border border-red-100"
                            title="Delete Lead"
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-slate-400">No leads found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          stats={{ currentPage: data.page, totalPages: data.totalPages }}
          onPageChange={(newPage) => fetchLeads(newPage, pageSize)}
          pageSize={pageSize === 5000 ? 'all' : pageSize}
          pageSizeOptions={[10, 20, 50, 100, 'all']}
          onPageSizeChange={(newSize) => {
             const sizeVal = newSize === 'all' ? 5000 : Number(newSize);
             setPageSize(sizeVal);
             sessionStorage.setItem(`bgi_leads_pageSize_${view}`, String(sizeVal));
          }}
        />
      </div>

      {isEditModalOpen && selectedLead && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[1000] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="p-6 border-b bg-slate-50 flex justify-between items-center">
              <h3 className="font-black text-slate-800 uppercase tracking-tight">Edit Lead Details</h3>
              <button onClick={() => setIsEditModalOpen(false)}><X size={20} /></button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase">First Name</label>
                  <input
                    className="w-full p-2 border rounded-lg text-sm outline-none focus:ring-2 ring-blue-500/20"
                    value={selectedLead.editFirstName || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      const last = selectedLead.editLastName || "";
                      setSelectedLead({ ...selectedLead, editFirstName: val, student_name: `${val} ${last}`.trim() });
                    }}
                  />
                </div>
                <div className="flex-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase">Last Name</label>
                  <input
                    className="w-full p-2 border rounded-lg text-sm outline-none focus:ring-2 ring-blue-500/20"
                    value={selectedLead.editLastName || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      const first = selectedLead.editFirstName || "";
                      setSelectedLead({ ...selectedLead, editLastName: val, student_name: `${first} ${val}`.trim() });
                    }}
                  />
                </div>
              </div>
              {selectedLead.domain && selectedLead.domain.toLowerCase().includes('overseas') && (
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase">Passport Number</label>
                  <input
                    className="w-full p-2 border rounded-lg text-sm outline-none focus:ring-2 ring-blue-500/20"
                    value={selectedLead.passport_number || ""}
                    onChange={(e) => setSelectedLead({ ...selectedLead, passport_number: e.target.value })}
                    placeholder="Optional unless Enrolled"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase">Email</label>
                  <input
                    className="w-full p-2 border rounded-lg text-sm"
                    value={selectedLead.email || ""}
                    onChange={(e) => setSelectedLead({ ...selectedLead, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase">Phone</label>
                  <input
                    className="w-full p-2 border rounded-lg text-sm"
                    value={selectedLead.phone || ""}
                    onChange={(e) => setSelectedLead({ ...selectedLead, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase">Category</label>
                  <select
                    className="w-full p-2 border rounded-lg text-sm bg-white"
                    value={selectedLead.category || ""}
                    onChange={(e) => setSelectedLead({ ...selectedLead, category: e.target.value, interested_in: "" })}
                  >
                    <option value="">Select Category</option>
                    {(masterData.find(d => {
                      const dName = (d.name || "").toLowerCase();
                      const lDom = (selectedLead.domain || "").toLowerCase();
                      return dName === lDom || dName.includes(lDom) || lDom.includes(dName);
                    })?.categories || []).map(c => (
                      <option key={c.id} value={c.category_name}>{c.category_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase">Interested In</label>
                  <select
                    className="w-full p-2 border rounded-lg text-sm bg-white"
                    value={selectedLead.interested_in || ""}
                    onChange={(e) => setSelectedLead({ ...selectedLead, interested_in: e.target.value })}
                  >
                    <option value="">Select Interest</option>
                    {(masterData.find(d => {
                      const dName = (d.name || "").toLowerCase();
                      const lDom = (selectedLead.domain || "").toLowerCase();
                      return dName === lDom || dName.includes(lDom) || lDom.includes(dName);
                    })?.categories?.find(c => c.category_name === selectedLead.category)
                      ?.values || []).map(v => (
                        <option key={v.id} value={v.sub_value}>{v.sub_value}</option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="mb-3">
                <label className="text-[10px] font-black text-slate-400 uppercase">Source</label>
                <SourceSelect
                  value={selectedLead.source || ""}
                  onChange={(src) => setSelectedLead({ ...selectedLead, source: src })}
                  placeholder="Select Source (e.g. Meta, Google)"
                  selectClassName="w-full p-2 border rounded-lg text-sm bg-white cursor-pointer"
                  inputClassName="w-full p-2 border border-blue-300 rounded-lg text-sm bg-white mt-1.5 focus:ring-2 ring-blue-500/20 outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase">Remarks</label>
                <input
                  className="w-full p-2 border rounded-lg text-sm"
                  value={selectedLead.remarks || ""}
                  onChange={(e) => setSelectedLead({ ...selectedLead, remarks: e.target.value })}
                />
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t flex gap-3">
              <button
                onClick={saveLeadEdit}
                className="flex-1 bg-blue-600 text-white py-2 rounded-xl font-bold hover:bg-blue-700 transition-all"
              >
                SAVE CHANGES
              </button>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="flex-1 bg-white border border-slate-200 py-2 rounded-xl font-bold text-slate-600"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

      {showHistoryModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[999] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[80vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="font-black text-slate-800 text-lg">LEAD EDIT HISTORY</h3>
                <p className="text-xs text-blue-600 font-bold uppercase tracking-wider">{historyCandidate}</p>
              </div>
              <button onClick={() => setShowHistoryModal(false)} className="bg-slate-200 hover:bg-slate-300 p-1 rounded-full transition-colors">
                <X size={20} className="text-slate-600" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              {remarksHistory.length > 0 ? remarksHistory.map((h, i) => (
                <div key={i} className="border-l-4 border-blue-500 pl-4 py-1 bg-slate-50/50 p-3 rounded-r-xl">
                  <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase mb-2">
                    <span className="text-blue-600">{h.action_type || "UPDATE"} by: {h.changed_by}</span>
                    <span>{new Date(h.changed_at).toLocaleString()}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-black uppercase mb-1">{h.field_name || "details"}</p>
                  <p className="text-sm text-slate-700 leading-relaxed font-medium">
                    <span className="text-slate-400">From:</span> {h.old_value || "-"}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed font-medium">
                    <span className="text-slate-400">To:</span> {h.new_value || "-"}
                  </p>
                </div>
              )) : (
                <p className="text-center text-slate-400 text-sm italic py-10">No history found for this lead.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {remarksHistoryModal.show && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[1000] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="font-black text-slate-800 text-lg uppercase tracking-tight">Remarks History</h3>
                <p className="text-xs text-blue-600 font-bold uppercase tracking-wider">{remarksHistoryModal.candidateName}</p>
              </div>
              <button
                onClick={() => setRemarksHistoryModal({ show: false, leadId: null, candidateName: "" })}
                className="bg-slate-200 hover:bg-slate-300 p-1.5 rounded-full transition-colors outline-none border-none"
              >
                <X size={18} className="text-slate-600" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {loadingRemarksHistory ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-3">
                  <div className="w-8 h-8 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin"></div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading remarks history...</p>
                </div>
              ) : leadRemarksList.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                        <th className="p-3.5">Date & Time</th>
                        <th className="p-3.5">Entered By / Send By</th>
                        <th className="p-3.5">Remark</th>
                        <th className="p-3.5 text-center">Type</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {leadRemarksList.map((r, i) => (
                        <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-3.5 text-[11px] text-slate-500 font-bold whitespace-nowrap leading-tight">
                            {new Date(r.date).toLocaleString("en-GB", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                              hour12: true
                            })}
                          </td>
                          <td className="p-3.5 text-[11.5px] font-bold text-slate-800 whitespace-nowrap leading-tight">
                            {r.author}
                          </td>
                          <td className="p-3.5 text-[11.5px] whitespace-pre-wrap break-words leading-relaxed max-w-xs md:max-w-md">
                            {(() => {
                                let text = r.text || '';
                                text = text.replace(/&lt;/g, '<').replace(/&gt;/g, '>');
                                text = text.replace(/<(br|p|div|li)[^>]*>/gi, '\n');
                                text = text.replace(/<[^>]+>/g, '');
                                text = text.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
                                return text.replace(/\n\s*\n/g, '\n\n').trim();
                            })()}
                          </td>
                          <td className="p-3.5 text-center whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${r.type === "Message"
                                ? "bg-blue-50 text-blue-600 border border-blue-100"
                                : "bg-emerald-50 text-emerald-600 border border-emerald-100"
                              }`}>
                              {r.type === "Message" ? "Mail Send" : "Update"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-16 text-slate-400 space-y-2">
                  <p className="text-sm font-bold uppercase tracking-wide">No remarks logged yet.</p>
                  <p className="text-xs text-slate-400">All edits to the lead's remarks or composed email messages will appear here.</p>
                </div>
              )}
            </div>
            <div className="p-4 bg-slate-50 border-t flex justify-between items-center">
              <div className="flex gap-2">
                {(() => {
                  const lead = data.leads.find(l => l.id === remarksHistoryModal.leadId);
                  const hasRemarks = lead && lead.remarks && String(lead.remarks).trim();
                  if (!hasRemarks) {
                    return (
                      <button
                        onClick={() => {
                          setRemarksText("");
                          setActiveSubModal('update_remarks');
                        }}
                        className="px-4 py-2.5 bg-amber-600 text-white rounded-xl font-bold text-xs hover:bg-amber-700 transition-colors shadow-md shadow-amber-600/10 uppercase tracking-wider flex items-center gap-1.5"
                      >
                        <PenTool size={13} /> Add Remarks
                      </button>
                    );
                  }
                  return null;
                })()}
                <button
                  onClick={() => {
                    const lead = data.leads.find(l => l.id === remarksHistoryModal.leadId);
                    if (lead) {
                      openComposeMail(lead);
                    }
                  }}
                  className="px-4 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-xs hover:bg-blue-700 transition-colors shadow-md shadow-blue-600/10 uppercase tracking-wider flex items-center gap-1.5"
                >
                  <Mail size={13} /> Compose Message
                </button>
              </div>
              <button
                onClick={() => setRemarksHistoryModal({ show: false, leadId: null, candidateName: "" })}
                className="px-5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-50 transition-colors shadow-sm uppercase tracking-wider"
              >
                Close
              </button>
            </div>
          </div>

          {/* FLOATING SUB-MODAL: UPDATE REMARKS */}
          {activeSubModal === 'update_remarks' && (() => {
            const lead = data.leads.find(l => l.id === remarksHistoryModal.leadId);
            return (
              <div className="fixed inset-0 bg-black/50 z-[1100] flex items-center justify-center p-4 backdrop-blur-[2px]">
                <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
                  <div className="p-5 border-b flex justify-between items-center bg-slate-50">
                    <div>
                      <h4 className="font-black text-slate-800 text-sm uppercase tracking-tight font-black uppercase">Update Manual Remarks</h4>
                      <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider">{remarksHistoryModal.candidateName}</p>
                    </div>
                    <button
                      onClick={() => setActiveSubModal(null)}
                      className="bg-slate-200 hover:bg-slate-300 p-1 rounded-full transition-colors"
                    >
                      <X size={16} className="text-slate-600" />
                    </button>
                  </div>
                  <div className="p-5 space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Remarks Content</label>
                      <textarea
                        value={remarksText}
                        onChange={(e) => setRemarksText(e.target.value)}
                        className="w-full min-h-[120px] p-3 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-semibold leading-relaxed bg-slate-50/50"
                        placeholder="Type your manual update remarks..."
                      />
                    </div>
                  </div>
                  <div className="p-4 bg-slate-50 border-t flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSubModal(null)}
                      className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition-all uppercase tracking-wider"
                      disabled={isSavingSubModal}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateRemarksSubmit(lead.id)}
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs shadow-md transition-all uppercase tracking-wider"
                      disabled={isSavingSubModal}
                    >
                      {isSavingSubModal ? "Saving..." : "Save Remarks"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* FLOATING SUB-MODAL: COMPOSE MAIL */}
          {activeSubModal === 'compose_mail' && (() => {
            const lead = data.leads.find(l => l.id === remarksHistoryModal.leadId);
            if (!lead) return null;
            return (
              <div className="fixed inset-0 bg-black/50 z-[1100] flex items-center justify-center p-4 backdrop-blur-[2px]">
                <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
                  <div className="p-5 border-b flex justify-between items-center bg-slate-50 shrink-0">
                    <div>
                      <h4 className="font-black text-slate-800 text-sm uppercase tracking-tight">Compose & Send Email</h4>
                      <p className="text-[10px] text-blue-600 font-bold uppercase tracking-wider">{remarksHistoryModal.candidateName}</p>
                    </div>
                    <button
                      onClick={() => setActiveSubModal(null)}
                      className="bg-slate-200 hover:bg-slate-300 p-1 rounded-full transition-colors"
                    >
                      <X size={16} className="text-slate-600" />
                    </button>
                  </div>

                  <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs font-semibold">
                    {loadingComposerData ? (
                      <div className="flex flex-col items-center justify-center py-20 space-y-3">
                        <div className="w-6 h-6 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin"></div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Loading recipient info...</p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase">Ref ID</label>
                            <input value={lead.lead_code || `#${lead.id}`} disabled className="w-full border border-slate-200 rounded-lg px-3 py-1.5 bg-slate-100 text-slate-500 font-bold text-xs" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[8px] font-black text-slate-400 uppercase">Subject</label>
                            <input
                              value={composerDraft.subject}
                              onChange={(e) => setComposerDraft((prev) => ({ ...prev, subject: e.target.value }))}
                              className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-xs outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all font-semibold"
                              placeholder="Enter subject..."
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setComposerDraft(prev => ({ ...prev, includeCandidateBCC: !prev.includeCandidateBCC }))}
                            className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${composerDraft.includeCandidateBCC ? "bg-blue-500" : "bg-slate-200"}`}
                          >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${composerDraft.includeCandidateBCC ? "translate-x-5" : "translate-x-1"}`} />
                          </button>
                          <div className="flex flex-col text-[10px]">
                            <span className="font-black uppercase text-slate-700">BCC Candidate</span>
                            <span className="text-[9px] font-bold text-slate-400 lowercase">{lead.email || "No email available"}</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[8px] font-black text-slate-400 uppercase">Description</label>
                          <textarea
                            value={composerDraft.description}
                            onChange={(e) => setComposerDraft((prev) => ({ ...prev, description: e.target.value }))}
                            className="w-full min-h-[100px] border border-slate-200 rounded-lg p-2.5 text-xs outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all font-semibold animate-none"
                            placeholder="Write message details..."
                          />
                        </div>

                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                          <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">File Attachment (PDF/Image)</label>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                setComposerDraft((prev) => ({
                                  ...prev,
                                  attachment: reader.result,
                                  attachmentName: file.name,
                                  attachmentType: file.type
                                }));
                              };
                              reader.readAsDataURL(file);
                            }}
                            className="text-[10px] w-full"
                          />
                          {composerDraft.attachment && (
                            <p className="text-[8px] text-emerald-600 mt-1 font-black uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded inline-block">
                              ✓ Attached: {composerDraft.attachmentName}
                            </p>
                          )}
                        </div>

                        {!isAgent && (
                          <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-sm">
                            <p className="bg-rose-50 p-2 text-[9px] font-black text-rose-600 uppercase tracking-widest border-b border-rose-100 flex items-center gap-1.5">
                              <Mail size={10} /> Recipient List (Auto-includes CCs)
                            </p>
                            <div className="p-3 space-y-3 max-h-[180px] overflow-y-auto custom-scrollbar">
                              {/* Managed System Emails */}
                              {composerSystemEmails.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-wider ml-1">System CC Recipients</p>
                                  <div className="grid grid-cols-1 gap-1">
                                    {composerSystemEmails.map(email => (
                                      <button
                                        key={email.id}
                                        type="button"
                                        onClick={() => toggleSystemRecipient(email.id)}
                                        className={`flex items-center justify-between p-1.5 rounded-lg border transition-all ${(composerDraft.systemRecipientIds || []).includes(email.id)
                                            ? "bg-blue-50 border-blue-200 text-blue-800"
                                            : "bg-white border-slate-100 hover:border-slate-200"
                                          }`}
                                      >
                                        <div className="flex items-center gap-2 text-left">
                                          <span className="text-[9px] font-black uppercase">{email.label || "System"}</span>
                                          <span className="text-[8px] font-bold text-slate-400 lowercase">({email.email_address})</span>
                                        </div>
                                        {(composerDraft.systemRecipientIds || []).includes(email.id) ? (
                                          <CheckCircle2 size={12} className="text-blue-500" />
                                        ) : (
                                          <div className="w-3 h-3 rounded-full border border-slate-300" />
                                        )}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Agent Specific Emails */}
                              {composerAgentEmails.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-[8px] font-black text-orange-400 uppercase tracking-wider ml-1">Company CC Recipients</p>
                                  <div className="grid grid-cols-1 gap-1">
                                    {composerAgentEmails.map(email => (
                                      <button
                                        key={email.id}
                                        type="button"
                                        onClick={() => toggleAgentRecipient(email.id)}
                                        className={`flex items-center justify-between p-1.5 rounded-lg border transition-all ${(composerDraft.agentRecipientIds || []).includes(email.id)
                                            ? "bg-orange-50 border-orange-200 text-orange-800"
                                            : "bg-white border-slate-100 hover:border-slate-200"
                                          }`}
                                      >
                                        <div className="flex items-center gap-2 text-left">
                                          <span className="text-[9px] font-black uppercase">Agent Contact</span>
                                          <span className="text-[8px] font-bold text-slate-400 lowercase">({email.email})</span>
                                        </div>
                                        {(composerDraft.agentRecipientIds || []).includes(email.id) ? (
                                          <CheckCircle2 size={12} className="text-orange-500" />
                                        ) : (
                                          <div className="w-3 h-3 rounded-full border border-slate-300" />
                                        )}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* CC Selection list (Staff) */}
                              {composerStaff.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-[8px] font-black text-emerald-500 uppercase tracking-wider ml-1">Domain Staff CC Recipients</p>
                                  <div className="grid grid-cols-1 gap-1">
                                    {composerStaff.map(s => (
                                      <button
                                        key={s.id}
                                        type="button"
                                        onClick={() => toggleRecipient(s.id)}
                                        className={`flex items-center justify-between p-1.5 rounded-lg border transition-all ${composerDraft.recipientUserIds.includes(Number(s.id))
                                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                            : "bg-white border-slate-100 hover:border-slate-200"
                                          }`}
                                      >
                                        <div className="flex items-center gap-2 text-left">
                                          <span className="text-[9px] font-black uppercase">{s.name}</span>
                                          <span className="text-[8px] font-bold text-slate-400 lowercase">({s.email || "-"} • {s.role})</span>
                                        </div>
                                        {composerDraft.recipientUserIds.includes(Number(s.id)) ? (
                                          <CheckCircle2 size={12} className="text-emerald-500" />
                                        ) : (
                                          <div className="w-3 h-3 rounded-full border border-slate-300" />
                                        )}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="space-y-1">
                          <label className="text-[8px] font-black text-slate-400 uppercase block mb-1">Primary Recipient Select (Main 'To' Address)</label>
                          <select
                            className="w-full p-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 bg-slate-50 outline-none transition-all cursor-pointer"
                            value={composerDraft.primarySystemEmailId}
                            onChange={(e) => setComposerDraft(prev => ({ ...prev, primarySystemEmailId: e.target.value }))}
                          >
                            <option value="">{isAgent ? "Default Company Recipient" : "Default (bluestoneocs@gmail.com)"}</option>
                            {composerSystemEmails.map(m => (
                              <option key={`sys-${m.id}`} value={m.id}>{m.label} ({m.email})</option>
                            ))}
                          </select>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="p-4 bg-slate-50 border-t flex shrink-0 gap-2 justify-end animate-none">
                    <button
                      type="button"
                      onClick={() => setActiveSubModal(null)}
                      className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition-all uppercase tracking-wider"
                      disabled={isSavingSubModal}
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={() => handleComposerSendMail(lead, true)}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs shadow-md transition-all uppercase tracking-wider"
                      disabled={isSavingSubModal || loadingComposerData}
                    >
                      Save & Send Mail
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {deleteModal.show && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[1000] p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-[2rem] max-w-md w-full shadow-2xl overflow-hidden border border-slate-100"
          >
            <div className="p-8 pb-4">
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                <Trash2 size={32} />
              </div>
              <h3 className="text-xl font-black text-slate-800 text-center uppercase tracking-tight mb-2">
                {deleteModal.title}
              </h3>
              <p className="text-sm text-slate-500 text-center font-medium px-4">
                Please provide a reason for this deletion. This will be recorded for audit purposes.
              </p>
            </div>

            <div className="p-8 pt-4 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Deletion Remarks</label>
                <textarea
                  value={deleteRemark}
                  onChange={(e) => setDeleteRemark(e.target.value)}
                  placeholder="Why is this record being deleted? (e.g., Duplicate, Junk, Not Interested...)"
                  className="w-full h-32 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-medium outline-none focus:ring-4 ring-red-500/5 focus:border-red-200 transition-all resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setDeleteModal({ show: false, ids: [], title: "" })}
                  className="flex-1 py-4 text-[10px] font-black rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all uppercase tracking-widest"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteWithRemark}
                  className="flex-1 py-4 text-[10px] font-black rounded-xl bg-red-600 text-white hover:bg-red-700 transition-all shadow-lg shadow-red-100 active:scale-95 uppercase tracking-widest"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default BGILeads;

const getStatusStyle = (status) => {
  switch (status) {
    case "New":
      return "bg-blue-100 text-blue-700";
    case "Follow Up":
      return "bg-orange-100 text-orange-700 font-bold";
    case "Waiting for Confirmation":
      return "bg-amber-100 text-amber-700";
    case "Enrolled":
      return "bg-green-100 text-green-700";
    case "Dropped":
      return "bg-slate-200 text-slate-700";
    case "Not Interested":
    case "Invalid":
      return "bg-red-100 text-red-700 border-red-200";
    default:
      return "bg-slate-100 text-slate-700";
  }
};
