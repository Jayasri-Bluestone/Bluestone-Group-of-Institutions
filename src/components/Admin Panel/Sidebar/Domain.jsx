import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';

import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
    RefreshCcw, History, Mail, Phone, Calendar,
    UserCheck, Search, Filter, X,
    Edit, Eye, Trash2,
    Delete,
    DeleteIcon,
    ChevronUp,
    ChevronDown,
    TrendingUp,
    Users,
    PenTool,
    CheckCircle2,
    FileText,
    UploadCloud,
    Send
, Upload} from 'lucide-react';
import Pagination from '../Layout/Pagination';
import LoadingScreen from '../Layout/LoadingScreen';
import OverseasApplicationTable from './OverseasApplicationTable';
import { confirmToast } from '../../../utils/toastConfirm';
import { parseAsIST, formatToLocalDateTime } from '../../../utils/timeUtils';
import { exportToExcel } from '../../../utils/exportExcel';
import { API_BASE_URL_PORTAL } from '../../../apiConfig';
import { RiDeleteBack2Fill, RiDeleteBin4Fill } from 'react-icons/ri';
import { BiExport } from 'react-icons/bi';
import { motion, AnimatePresence } from 'framer-motion';
import SourceSelect from '../../common/SourceSelect';
import { STATIC_SOURCES } from '../../../utils/sourceConstants';
const DomainPage = ({ domain, user }) => {
    const getTier = (u) => {
        if (u?.tier) return u.tier;
        const r = u?.role || '';
        if (['Main Admin', 'MD', 'GM', 'Super Admin'].includes(r)) return 'SUPER_ADMIN';
        if (['TL', 'Coordinator', 'Head', 'Admin'].includes(r)) return 'ADMIN';
        return 'STAFF';
    };
    const getSlug = (name = '') => {
        const cleanName = String(name || '').trim();
        const normalized = cleanName.toLowerCase().replace(/^bluestone\s+/, '');
        const mapping = {
            'ias academy': 'ias',
            'techpark': 'techpark',
            'overseas': 'overseas',
            'placements': 'placements',
            'language hub': 'languages',
            'elite sports': 'sports',
            'preschool': 'preschool',
            'startup': 'startup',
        };
        return mapping[normalized] || normalized.replace(/\s+/g, '-');
    };
    const isSuperAdmin = getTier(user) === 'SUPER_ADMIN';
    const isAdminTier = getTier(user) === 'ADMIN' || isSuperAdmin;
    const isStaffTier = getTier(user) === 'STAFF';
    const isAgent = user?.user_type === 'AGENT' || String(user?.role || '').toLowerCase().includes('agent');
    const location = useLocation();
    const navigate = useNavigate();
    const hasFocusedLeadRef = useRef(false);
    const requestSeqRef = useRef(0);
    const focusLeadId = location.state?.focusLeadId || null;
    const focusLeadCode = location.state?.focusLeadCode || null;
    const hasAppliedFocusRef = useRef(null); // Store the applied ID/Code to detect changes

    const [data, setData] = useState({
        leads: [],
        totalPages: 1,
        page: 1,
        total: 0
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [viewMode, setViewMode] = useState(() => {
        try {
            const qp = new URLSearchParams(window.location.search);
            const viewQ = qp.get('view');
            const normalizedView = (viewQ || 'all').toLowerCase();
            return normalizedView === 'pending' ? 'waiting' : normalizedView;
        } catch (e) {
            return 'all';
        }
    });
    const [statusFilter, setStatusFilter] = useState(() => {
        try {
            const qp = new URLSearchParams(window.location.search);
            const statusQ = qp.get('status');
            const viewQ = qp.get('view');
            const normalizedView = (viewQ || 'all').toLowerCase();
            if ((!viewQ || normalizedView === 'all') && !statusQ) {
                return 'New';
            }
            return statusQ || 'All';
        } catch (e) {
            return 'New';
        }
    });
    const [pendingOnly, setPendingOnly] = useState(() => {
        try {
            const qp = new URLSearchParams(window.location.search);
            return qp.get('pending') === '1';
        } catch (e) {
            return false;
        }
    });
    const [todayOnly, setTodayOnly] = useState(() => {
        try {
            const qp = new URLSearchParams(window.location.search);
            return qp.get('today') === '1';
        } catch (e) {
            return false;
        }
    });
    const [drillDate, setDrillDate] = useState(() => {
        try {
            const qp = new URLSearchParams(window.location.search);
            return qp.get('date');
        } catch (e) {
            return null;
        }
    });
    const [drillStartDate, setDrillStartDate] = useState(() => {
        try {
            const qp = new URLSearchParams(window.location.search);
            return qp.get('startDate');
        } catch (e) {
            return null;
        }
    });
    const [drillEndDate, setDrillEndDate] = useState(() => {
        try {
            const qp = new URLSearchParams(window.location.search);
            return qp.get('endDate');
        } catch (e) {
            return null;
        }
    });
    const [assignedTo, setAssignedTo] = useState(() => {
        try {
            const qp = new URLSearchParams(window.location.search);
            return qp.get('assignedTo') || 'All';
        } catch (e) {
            return 'All';
        }
    });
    const [pipelineStatusFilter, setPipelineStatusFilter] = useState(() => {
        try {
            const qp = new URLSearchParams(window.location.search);
            return qp.get('pipeline_status') || 'All';
        } catch (e) {
            return 'All';
        }
    });
    const [staffList, setStaffList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [remarksHistory, setRemarksHistory] = useState([]);
    const [historyCandidate, setHistoryCandidate] = useState('');
    const [remarksHistoryModal, setRemarksHistoryModal] = useState({ show: false, leadId: null, candidateName: "" });
    const [leadRemarksList, setLeadRemarksList] = useState([]);
    const [loadingRemarksHistory, setLoadingRemarksHistory] = useState(false);
    const [pageSize, setPageSize] = useState(10);
    const [pageSizeValue, setPageSizeValue] = useState(10);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedLead, setSelectedLead] = useState(null);
    const [masterData, setMasterData] = useState([]);
    const [selectedLeadIds, setSelectedLeadIds] = useState([]);
    const [bulkAssignStaff, setBulkAssignStaff] = useState("");
    const [bulkPipelineStatus, setBulkPipelineStatus] = useState("");
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [interestFilter, setInterestFilter] = useState('All');
    const isOverseasDomain = String(domain || '').toLowerCase().includes('overseas');
    const [sortBy, setSortBy] = useState(() => (isOverseasDomain ? 'updated_at' : 'created_at'));
    const [sortOrder, setSortOrder] = useState('desc');
    const [deleteModal, setDeleteModal] = useState({ show: false, ids: [], title: "" });
    const [deleteRemark, setDeleteRemark] = useState("");
    const [companyFilter, setCompanyFilter] = useState(() => {
        try {
            const qp = new URLSearchParams(window.location.search);
            return qp.get('company') || 'All';
        } catch (e) {
            return 'All';
        }
    });
    const [sourceTypeFilter, setSourceTypeFilter] = useState('All');
    const [sourceFilter, setSourceFilter] = useState('All');
    const [availableSources, setAvailableSources] = useState([]);
    const [isCustomFilter, setIsCustomFilter] = useState(false);

    const otherSources = useMemo(() => {
        const staticLower = new Set(STATIC_SOURCES.map(s => s.toLowerCase()));
        return (availableSources || [])
            .map(s => String(s).trim())
            .filter(s => s && !staticLower.has(s.toLowerCase()));
    }, [availableSources]);
    const [tableDisplayMode, setTableDisplayMode] = useState('enquiries');
    const [pipelineModalState, setPipelineModalState] = useState({ show: false, status: '', universityName: '', courseName: '', remarks: '', file: null });
    const [agentCompanies, setAgentCompanies] = useState([]);
    const AUTO_REFRESH_MS = 300000; // Updated from 30s to 5m to prevent DB exhaust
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
    const fetchDomainData = useCallback(async (pageParam = null, limitParam = null, options = {}) => {
        const { silent = false } = options;
        const requestId = ++requestSeqRef.current;
        if (!silent) setLoading(true);
        try {
            // Group filters to detect changes (should reset page to 1 on filter changes)
            const currentFilters = {
                domain,
                pageSize,
                categoryFilter,
                interestFilter,
                statusFilter,
                searchTerm,
                viewMode,
                assignedTo,
                todayOnly,
                drillDate,
                drillStartDate,
                drillEndDate,
                companyFilter,
                sourceTypeFilter,
                sourceFilter
            };

            const isFirstLoad = !prevFiltersRef.current.domain;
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

            const savedPageKey = `domain_leads_page_${domain}_${viewMode}`;
            const savedLimitKey = `domain_leads_pageSize_${domain}`;

            const savedPage = Number(sessionStorage.getItem(savedPageKey)) || 1;

            let page = pageParam !== null ? pageParam : savedPage;
            let limit = limitParam !== null ? limitParam : pageSize;

            if (filterChanged && pageParam === null) {
                page = 1;
            }

            sessionStorage.setItem(savedPageKey, String(page));
            sessionStorage.setItem(savedLimitKey, String(limit));
            const token = localStorage.getItem('token');
            const getUserDomains = (domainStr) => {
                if (!domainStr) return [];
                return domainStr.split(',').map(d => d.trim()).filter(Boolean);
            };
            const userDomainsList = getUserDomains(user?.domain);
            
            const isUserDomain = (domainName = '') => {
                if (!domainName) return false;
                const lower = domainName.toLowerCase().trim();

                return userDomainsList.some(ud => {
                    if (!ud) return false;
                    const udLower = ud.toLowerCase().trim();

                    if (lower === udLower || udLower.includes(udLower) || lower.includes(udLower)) return true;

                    const cleanLower = lower.replace(/^(bluestone|bgoi)\s+/i, '').trim();
                    const cleanUd = udLower.replace(/^(bluestone|bgoi)\s+/i, '').trim();

                    if (cleanLower === cleanUd || cleanUd.includes(cleanLower) || cleanLower.includes(cleanUd)) return true;

                    if (cleanLower === 'ias' && cleanUd.includes('academy')) return true;
                    if (cleanUd === 'ias' && cleanLower.includes('academy')) return true;

                    return false;
                });
            };

            const hasAccess = isSuperAdmin || isUserDomain(domain);

            const finalDomain = hasAccess
                ? domain
                : (userDomainsList.length > 0 ? userDomainsList[0] : user.domain);
            const isWaitingView = viewMode === 'waiting';
            if (isWaitingView) {
                const params = new URLSearchParams({
                    page: '1',
                    limit: '5000'
                });
                if (categoryFilter !== 'All') params.set('category', categoryFilter);
                if (interestFilter !== 'All') params.set('interest', interestFilter);
                if (pipelineStatusFilter !== 'All') params.set('pipeline_status', pipelineStatusFilter);
                if (assignedTo !== 'All') params.set('assigned_to', assignedTo);
                if (searchTerm.trim()) params.set('search', searchTerm.trim());
                if (todayOnly) params.set('today', '1');
                if (drillDate) params.set('date', drillDate);
                if (drillStartDate) params.set('startDate', drillStartDate);
                if (drillEndDate) params.set('endDate', drillEndDate);
                if (companyFilter !== 'All') params.set('company_name', companyFilter);
                if (sourceTypeFilter !== 'All') params.set('source_type', sourceTypeFilter);
                if (sourceFilter !== 'All') params.set('source', sourceFilter);
                const url = `${API_BASE_URL_PORTAL}/api/leads/domain/${encodeURIComponent(finalDomain)}?${params.toString()}`;
                const res = await fetch(url, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.status === 403) {
                    console.error("Access denied");
                    return;
                }
                const result = await res.json();
                if (!res.ok) return;
                let rows = Array.isArray(result.leads) ? result.leads : [];
                rows = rows.filter((lead) => {
                    const st = String(lead.status || '').trim().toLowerCase();
                    const knownNonWaiting = ['new', 'follow up', 'enrolled', 'invalid', 'dropped', 'contacted', 'confirmed', 'interested', 'not interested'];
                    return st.includes('waiting') || !knownNonWaiting.includes(st);
                });


                // Client-side sorting for waiting views
                rows.sort((a, b) => {
                    let aVal = a[sortBy === 'student_name' ? 'student_name' : sortBy];
                    let bVal = b[sortBy === 'student_name' ? 'student_name' : sortBy];

                    if (sortBy === 'created_at') {
                        aVal = new Date(aVal || 0);
                        bVal = new Date(bVal || 0);
                    } else if (typeof aVal === 'string') {
                        aVal = aVal.toLowerCase();
                        bVal = bVal.toLowerCase();
                    }

                    if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
                    if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
                    return 0;
                });

                const total = rows.length;
                const safeLimit = Math.max(Number(limit) || 10, 1);
                const totalPages = Math.max(Math.ceil(total / safeLimit), 1);
                const safePage = Math.min(Math.max(Number(page) || 1, 1), totalPages);
                const start = (safePage - 1) * safeLimit;
                const pagedRows = rows.slice(start, start + safeLimit);
                if (requestId !== requestSeqRef.current) return;
                setData({
                    leads: pagedRows,
                    totalPages,
                    page: safePage,
                    total
                });
                sessionStorage.setItem(`domain_leads_page_${domain}_${viewMode}`, String(safePage));
                return;
            }
            const params = new URLSearchParams();
            params.set('page', String(page));
            params.set('limit', String(limit));
            params.set('sortBy', sortBy);
            params.set('sortOrder', sortOrder);
            if (categoryFilter !== 'All') params.set('category', categoryFilter);
            if (interestFilter !== 'All') params.set('interest', interestFilter);
            if (pipelineStatusFilter !== 'All') params.set('pipeline_status', pipelineStatusFilter);
            if (domain.toLowerCase() === 'franchise' || domain.toLowerCase() === 'college contacts') {
                if (viewMode === 'all') params.set('status', 'New');
                else if (viewMode === 'contacted') params.set('status', 'Contacted');
                else if (viewMode === 'waiting') params.set('status', 'Waiting for Confirmation');
                else if (viewMode === 'confirmed') params.set('status', 'Confirmed');
                else if (viewMode === 'interested') params.set('status', 'Interested');
                else if (viewMode === 'not-interested') params.set('status', 'Not Interested,Invalid');
                else if (viewMode === 'dropped') params.set('status', 'Dropped');
                else if (statusFilter !== 'All') params.set('status', statusFilter);
            } else {
                if (viewMode === 'all') params.set('status', 'New');
                else if (viewMode === 'lead-status') params.set('status', 'Follow Up');
                else if (viewMode === 'invalid') params.set('status', 'Not Interested,Invalid');
                else if (viewMode === 'dropped') params.set('status', 'Dropped');
                else if (viewMode === 'payment') params.set('payment_status', 'Advance payment,Partial Payment,Full payment,No Fee');
                else if (statusFilter !== 'All') {
                    params.set('status', statusFilter);
                }
            }
            if (assignedTo !== 'All') params.set('assigned_to', assignedTo);
            if (searchTerm.trim()) params.set('search', searchTerm.trim());
            if (todayOnly) params.set('today', '1');
            if (drillDate) params.set('date', drillDate);
            if (drillStartDate) params.set('startDate', drillStartDate);
            if (drillEndDate) params.set('endDate', drillEndDate);
            if (companyFilter !== 'All') params.set('company_name', companyFilter);
            if (sourceTypeFilter !== 'All') params.set('source_type', sourceTypeFilter);
            if (sourceFilter !== 'All') params.set('source', sourceFilter);
            const url = `${API_BASE_URL_PORTAL}/api/leads/domain/${encodeURIComponent(finalDomain)}?${params.toString()}`;
            const res = await fetch(url, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.status === 403) {
                console.error("❌ Access denied");
                return;
            }
            const result = await res.json();
            if (res.ok) {
                const pagination = result.pagination || {};
                if (requestId !== requestSeqRef.current) return;
                const fetchedPage = pagination.currentPage || page;
                setData({
                    leads: result.leads || [],
                    totalPages: pagination.totalPages || 1,
                    page: fetchedPage,
                    total: pagination.total || 0
                });
                sessionStorage.setItem(`domain_leads_page_${domain}_${viewMode}`, String(fetchedPage));
            }
        } catch (err) {
            console.error("Fetch failed:", err);
        } finally {
            if (requestId === requestSeqRef.current) setLoading(false);
        }
    }, [user, domain, pageSize, categoryFilter, interestFilter, statusFilter, searchTerm, viewMode, sortBy, sortOrder, assignedTo, todayOnly, drillDate, drillStartDate, drillEndDate, companyFilter, sourceTypeFilter, sourceFilter, pipelineStatusFilter]);

    useEffect(() => {
        // Reset when the focusLeadCode changes (e.g., a new search)
        if (focusLeadCode && hasAppliedFocusRef.current !== focusLeadCode) {
            setSearchTerm(String(focusLeadCode));
            hasAppliedFocusRef.current = focusLeadCode;
            fetchDomainData(1); // Force return to page 1
        }
    }, [focusLeadCode, fetchDomainData]);
    useEffect(() => {
        if (isSuperAdmin) return; // Super admin can access any domain
        const getUserDomains = (domainStr) => {
            if (!domainStr) return [];
            return domainStr.split(',').map(d => d.trim()).filter(Boolean);
        };
        const userDomainsList = getUserDomains(user?.domain);
        if (userDomainsList.length === 0) return;

        const isUserDomain = (domainName = '') => {
            if (!domainName) return false;
            const lower = domainName.toLowerCase().trim();

            return userDomainsList.some(ud => {
                if (!ud) return false;
                const udLower = ud.toLowerCase().trim();

                if (lower === udLower || udLower.includes(udLower) || lower.includes(udLower)) return true;

                const cleanLower = lower.replace(/^(bluestone|bgoi)\s+/i, '').trim();
                const cleanUd = udLower.replace(/^(bluestone|bgoi)\s+/i, '').trim();

                if (cleanLower === cleanUd || cleanUd.includes(cleanLower) || cleanLower.includes(cleanUd)) return true;

                if (cleanLower === 'ias' && cleanUd.includes('academy')) return true;
                if (cleanUd === 'ias' && cleanLower.includes('academy')) return true;

                return false;
            });
        };

        const hasAccess = isUserDomain(domain);
        if (!hasAccess) {
            // Redirect to the user's first assigned domain
            const fallback = userDomainsList[0];
            const fallbackSlug = getSlug(fallback);
            navigate(`/portal/domain/${fallbackSlug}`, { replace: true });
        }
    }, [domain, user, navigate, isSuperAdmin]);
    useEffect(() => {
        setPageSize(10);
        setPageSizeValue(10);
    }, [domain]);
    const fetchUsers = useCallback(async () => {
        if (!isAdminTier) return;
        try {
            const domainParam = encodeURIComponent(domain || '');
            const companyParam = companyFilter !== 'All' ? `&company_name=${encodeURIComponent(companyFilter)}` : '';
            const sourceParam = sourceTypeFilter !== 'All' ? `&source_type=${encodeURIComponent(sourceTypeFilter)}` : '';
            const headers = { 'Authorization': `Bearer ${localStorage.getItem('token')}` };

            const [staffRes, tlRes] = await Promise.all([
                fetch(`${API_BASE_URL_PORTAL}/api/staff-list?domain=${domainParam}${companyParam}${sourceParam}`, { headers }),
                fetch(`${API_BASE_URL_PORTAL}/api/tl-list?domain=${domainParam}${companyParam}${sourceParam}`, { headers })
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
        } catch (err) {
            console.error(err);
        }
    }, [isAdminTier, domain, user.id, companyFilter, sourceTypeFilter]);
    useEffect(() => {
        fetchDomainData();
        fetchUsers();
    }, [fetchDomainData, fetchUsers]);

    useEffect(() => {
        const isLeadCenter = String(domain || '').toLowerCase() === 'lead center';
        if (isLeadCenter && isSuperAdmin) {
            const fetchAgentCompanies = async () => {
                try {
                    const res = await fetch(`${API_BASE_URL_PORTAL}/api/master/agent-companies`, {
                        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                    });
                    if (res.ok) {
                        const json = await res.json();
                        setAgentCompanies(json || []);
                        if (json && json.length > 0 && companyFilter === 'All') {
                            setCompanyFilter(json[0]);
                        }
                    }
                } catch (err) {
                    console.error("Failed to fetch agent companies", err);
                }
            };
            fetchAgentCompanies();
        }
    }, [domain, isSuperAdmin]);
    useEffect(() => {
        const timer = setInterval(() => {
            fetchDomainData(data.page || 1, pageSize, { silent: true });
        }, AUTO_REFRESH_MS);
        return () => clearInterval(timer);
    }, [fetchDomainData, data.page, pageSize]);
    const resetFilters = () => {
        setSearchTerm('');
        setStatusFilter('All');
        setCategoryFilter('All');
        setInterestFilter('All');
        setDrillDate(null);
        setDrillStartDate(null);
        setDrillEndDate(null);
        setAssignedTo('All');
        setPipelineStatusFilter('All');
        setSearchTerm('');
        setSourceFilter('All');
        setPendingOnly(false);
        setTodayOnly(false);
        setSourceTypeFilter('All');
        setCompanyFilter('All');
        setSourceFilter('All');
        setIsCustomFilter(false);
    };
    const deleteLead = async (id, name) => {
        setDeleteRemark("");
        setDeleteModal({ show: true, ids: [id], title: `Delete "${name}"?` });
    };

    const deleteLeadById = async (id, options = {}) => {
        const { skipConfirm = false, suppressRefresh = false, suppressToast = false, remarks = null } = options;
        if (!skipConfirm) {
            // Handled by modal now
            return false;
        }
        const tid = suppressToast ? null : toast.loading("Deleting lead...");
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${id}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ remarks })
            });
            if (res.ok) {
                if (!suppressToast) toast.success("Lead deleted successfully", { id: tid });
                if (!suppressRefresh) fetchDomainData(data.page);
                return true;
            } else {
                const error = await res.json();
                if (!suppressToast) toast.error(error.message || "Delete failed", { id: tid });
                return false;
            }
        } catch (err) {
            console.error("Delete Error:", err);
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
            fetchDomainData(data.page, pageSize);
        } catch (err) {
            toast.error("An error occurred during deletion", { id: tid });
        }
    };
    const handleEditLead = (lead) => {
        setSelectedLead({ ...lead });
        setIsEditModalOpen(true);
    };
    const saveLeadEdit = async () => {
        const tid = toast.loading("Saving lead changes...");
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${selectedLead.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(selectedLead)
            });
            if (res.ok) {
                setIsEditModalOpen(false);
                toast.success("Lead updated", { id: tid });
                fetchDomainData(data.page);
            } else {
                const error = await res.json().catch(() => ({}));
                toast.error(error.message || error.msg || "Failed to update lead details", { id: tid });
            }
        } catch (err) {
            console.error("Update error:", err);
            toast.error("Failed to update lead details", { id: tid });
        }
    };
    useEffect(() => {
        const qp = new URLSearchParams(location.search);
        const statusQ = qp.get('status');
        const pendingQ = qp.get('pending');
        const todayQ = qp.get('today');
        const viewQ = qp.get('view');
        const staffQ = qp.get('assignedTo');
        const companyQ = qp.get('company');
        const pipelineStatusQ = qp.get('pipeline_status');
        const dateQ = qp.get('date');
        const startQ = qp.get('startDate');
        const endQ = qp.get('endDate');

        if (companyQ) setCompanyFilter(companyQ);
        if (staffQ) {
            setAssignedTo(staffQ);
        } else {
            setAssignedTo('All');
        }

        if (pipelineStatusQ) {
            setPipelineStatusFilter(pipelineStatusQ);
        } else {
            setPipelineStatusFilter('All');
        }

        const normalizedView = (viewQ || 'all').toLowerCase();
        setViewMode(normalizedView === 'pending' ? 'waiting' : normalizedView);

        // If view is 'all' (All Enquiries) and no explicit status is provided, default to 'New'
        if ((!viewQ || normalizedView === 'all') && !statusQ) {
            setStatusFilter('New');
        } else {
            setStatusFilter(statusQ || 'All');
        }

        setPendingOnly(pendingQ === '1');
        setTodayOnly(todayQ === '1');
        setAssignedTo(staffQ || 'All');
        setCompanyFilter(companyQ || 'All');
        setDrillDate(dateQ);
        setDrillStartDate(startQ);
        setDrillEndDate(endQ);
    }, [location.search]);
    useEffect(() => {
        // Reset the focused lead guard when the target ID changes
        hasFocusedLeadRef.current = false;
    }, [focusLeadId]);

    useEffect(() => {
        if (!focusLeadId || hasFocusedLeadRef.current || data.leads.length === 0) return;
        const match = data.leads.find((lead) => Number(lead.id) === Number(focusLeadId));
        if (match) {
            hasFocusedLeadRef.current = true;

            // Delay scrolling slightly to ensure DOM is fully ready
            setTimeout(() => {
                const el = document.getElementById(`lead-row-${focusLeadId}`);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }, 300);
        }
    }, [focusLeadId, data.leads, handleEditLead]);
    const updateStatus = async (leadId, newStatus, customSuccessMessage = null, leadName = '') => {
        if (newStatus === "Enrolled") {
            const lead = data.leads.find(l => l.id === leadId);
            const ps = (lead?.payment_status || "").trim().toLowerCase();
            const allowedForEnrollment = ["advance payment", "partial payment", "full payment", "no fee"];
            if (!allowedForEnrollment.includes(ps)) {
                toast.error("Please update payment status before enrolling.");
                fetchDomainData(data.page);
                return false;
            }
        }

        const confirmed = await confirmToast(
            `Move ${leadName ? `"${leadName}" ` : ''}to ${newStatus}?`,
            "Move"
        );
        if (!confirmed) {
            fetchDomainData(data.page);
            return false;
        }
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ leadId, status: newStatus })
            });
            if (res.ok) {
                hasFocusedLeadRef.current = false;
                toast.success(customSuccessMessage || `Status updated to ${newStatus}`);
                hasFocusedLeadRef.current = false;
                fetchDomainData(data.page);
                return true;
            } else {
                toast.error("Failed to update status");
                return false;
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to update status");
            return false;
        }
    };
    const assignLead = async (leadId, staffId, staffName) => {
        const tid = toast.loading("Assigning lead...");
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/assign`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                body: JSON.stringify({ leadId, staffId, staffName })
            });
            if (res.ok) {
                toast.success(`Assigned to ${staffName || "staff"}`, { id: tid });
                fetchDomainData(data.page);
            } else {
                const error = await res.json().catch(() => ({}));
                toast.error(error.msg || "Assignment failed", { id: tid });
            }
        } catch {
            toast.error("Assignment failed", { id: tid });
        }
    };
    const fetchLeadHistory = async (leadId, candidateName) => {
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/history/leads/${leadId}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (!res.ok) {
                setRemarksHistory([]);
                toast.error(`History API error (${res.status}). Restart backend and try again.`);
                return;
            }
            const contentType = res.headers.get('content-type') || '';
            if (!contentType.includes('application/json')) {
                setRemarksHistory([]);
                toast.error('History API did not return JSON. Check backend route.');
                return;
            }
            setRemarksHistory(await res.json());
            setHistoryCandidate(candidateName);
            setShowHistoryModal(true);
        } catch (err) { console.error(err); }
    };
    const fetchLeadRemarksHistory = async (leadId, candidateName) => {
        setLoadingRemarksHistory(true);
        setRemarksHistoryModal({ show: true, leadId, candidateName });
        setLeadRemarksList([]);
        try {
            const token = localStorage.getItem('token');
            const headers = { 'Authorization': `Bearer ${token}` };
            const [historyRes, messagesRes] = await Promise.all([
                fetch(`${API_BASE_URL_PORTAL}/api/history/leads/${leadId}`, { headers }),
                fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/remark-messages`, { headers })
            ]);
            let mergedRemarks = [];
            if (historyRes.ok) {
                const history = await historyRes.json();
                const remarkEdits = (history || [])
                    .filter(h => String(h.field_name || '').toLowerCase() === 'remarks')
                    .map(h => ({
                        date: h.changed_at || h.created_at,
                        text: h.new_value || '-',
                        author: h.changed_by || 'Staff',
                        type: 'Edit'
                    }));
                mergedRemarks = [...mergedRemarks, ...remarkEdits];
            }
            if (messagesRes.ok) {
                const messages = await messagesRes.json();
                const remarkMsgs = (messages || []).map(m => ({
                    date: m.created_at,
                    text: m.subject ? `[${m.subject}] ${m.description || ''}` : (m.description || '-'),
                    author: m.created_by || 'Staff',
                    type: 'Message'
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
    const filteredLeads = data.leads.filter(lead => {
        const q = searchTerm.toLowerCase();
        const leadStatus = String(lead.status || '').trim().toLowerCase();
        const leadPayment = String(lead.payment_status || '').trim().toLowerCase();
        const matchesSearch =
            (lead.student_name || '').toLowerCase().includes(q) ||
            (lead.phone || '').includes(searchTerm) ||
            (lead.email || '').toLowerCase().includes(q) ||
            (lead.lead_code || '').toLowerCase().includes(q) ||
            (lead.remarks || '').toLowerCase().includes(q) ||
            (lead.source || '').toLowerCase().includes(q);
        const matchesAssigned =
            assignedTo === 'All' || String(lead.assigned_to) === String(assignedTo);
        const normalizedStatusFilter = String(statusFilter || 'All').trim().toLowerCase();
        const matchesStatus =
            normalizedStatusFilter === 'all' || leadStatus === normalizedStatusFilter;
        const matchesCategory =
            categoryFilter === 'All' || lead.category === categoryFilter;
        const matchesInterest =
            interestFilter === 'All' || lead.interested_in === interestFilter;
        const hasAssignedStaff = Boolean(lead.assigned_to || lead.assigned_to_name);
        const isPendingLead = !hasAssignedStaff;
        const matchesPending = !pendingOnly || isPendingLead;
        const matchesToday = !todayOnly || (() => {
            if (!lead.created_at) return false;
            const leadDate = parseAsIST(lead.created_at);
            const now = new Date();
            return (
                leadDate.getFullYear() === now.getFullYear() &&
                leadDate.getMonth() === now.getMonth() &&
                leadDate.getDate() === now.getDate()
            );
        })();
        const isFocusedLead = focusLeadId && Number(lead.id) === Number(focusLeadId);
        const isSearching = searchTerm.trim().length > 0;

        return (
            (isFocusedLead || matchesSearch) &&
            (isFocusedLead || matchesAssigned) &&
            (isFocusedLead || matchesStatus) &&
            (isFocusedLead || matchesCategory) &&
            (isFocusedLead || matchesInterest) &&
            (isFocusedLead || matchesPending) &&
            matchesToday
        );
    });

    const fetchMaster = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/master/full-structure`);
            const json = await res.json();
            setMasterData(json || []);

            const srcRes = await fetch(`${API_BASE_URL_PORTAL}/api/master/sources`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            if (srcRes.ok) {
                const srcJson = await srcRes.json();
                setAvailableSources(srcJson || []);
            }
        } catch (err) {
            console.error("Master fetch failed", err);
        }
    }, []);
    useEffect(() => {
        fetchMaster();
    }, [fetchMaster]);
    const isLeadCenter = String(domain || '').toLowerCase() === 'lead center';
    const domainMaster = masterData.find(
        d => d.name?.toLowerCase() === domain?.toLowerCase()
    );

    let categories = [];
    if (isLeadCenter) {
        // For Lead Center, combine all unique categories from all domains
        const catMap = new Map();
        masterData.forEach(d => {
            (d.categories || []).forEach(c => {
                if (!catMap.has(c.category_name)) {
                    catMap.set(c.category_name, { ...c });
                } else {
                    // Merge values/interests for the same category name
                    const existing = catMap.get(c.category_name);
                    const existingValIds = new Set(existing.values.map(v => v.id));
                    (c.values || []).forEach(v => {
                        if (!existingValIds.has(v.id)) {
                            existing.values.push(v);
                        }
                    });
                }
            });
        });
        categories = Array.from(catMap.values()).sort((a, b) =>
            (a.category_name || "").localeCompare(b.category_name || "")
        );
    } else {
        categories = (domainMaster?.categories || []).sort((a, b) =>
            (a.category_name || "").localeCompare(b.category_name || "")
        );
    }

    const allValues = categories.flatMap(c => c.values || []);
    const enableTableScroll =
        (pageSizeValue === 'all' && filteredLeads.length > 10) ||
        (pageSizeValue !== 'all' && Number(pageSizeValue) > 10);
    const handlePageSizeChange = (value) => {
        if (value === 'all') {
            const allLimit = Math.max(data.total || 0, 1);
            setPageSizeValue('all');
            setPageSize(allLimit);
            return;
        }
        const numeric = Number(value);
        setPageSizeValue(numeric);
        setPageSize(numeric);
    };

    const overseasApplicationStatuses = ['Enrolled', 'Visa Approved', 'Visa Processing', 'Offer Received', 'University Applied', 'CAS / I-20 Processing', 'Document Collection'];
    const displayedLeads = useMemo(() => {
        const applicationLeads = filteredLeads.filter((lead) => overseasApplicationStatuses.includes(lead.status) || lead.overseas_pipeline_status);
        const sourceLeads = tableDisplayMode === 'applications' ? applicationLeads : filteredLeads;

        if (!isOverseasDomain) return sourceLeads;

        return [...sourceLeads].sort((a, b) => {
            const aTime = new Date(a.updated_at || a.latest_remark_at || a.created_at || 0).getTime();
            const bTime = new Date(b.updated_at || b.latest_remark_at || b.created_at || 0).getTime();
            return bTime - aTime;
        });
    }, [filteredLeads, tableDisplayMode, isOverseasDomain]);

    const visibleLeadIds = useMemo(() => displayedLeads.map((lead) => lead.id), [displayedLeads]);
    const visibleLeadIdSet = useMemo(() => new Set(visibleLeadIds), [visibleLeadIds]);
    const selectedLeadSet = useMemo(() => new Set(selectedLeadIds), [selectedLeadIds]);
    const allVisibleSelected =
        visibleLeadIds.length > 0 && visibleLeadIds.every((id) => selectedLeadSet.has(id));

    useEffect(() => {
        setSelectedLeadIds((prev) => {
            const next = prev.filter((id) => visibleLeadIdSet.has(id));
            if (next.length === prev.length && next.every((v, i) => v === prev[i])) {
                return prev;
            }
            return next;
        });
    }, [visibleLeadIdSet]);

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

    const bulkAssignLeads = async () => {
        if (selectedLeadIds.length === 0) return;
        if (!bulkAssignStaff) {
            toast.error("Please select a staff member");
            return;
        }

        const selectedStaff = staffList.find(s => s.id.toString() === bulkAssignStaff) ||
            (bulkAssignStaff === user.id.toString() ? { id: user.id, name: user.name } : null);

        const confirmed = await confirmToast(
            `Assign ${selectedLeadIds.length} lead(s) to ${selectedStaff?.name || "selected staff"}?`,
            "Assign"
        );
        if (!confirmed) return;

        const tid = toast.loading(`Assigning ${selectedLeadIds.length} lead(s)...`);
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/bulk-assign`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    leadIds: selectedLeadIds,
                    staffId: bulkAssignStaff,
                    staffName: selectedStaff?.name
                })
            });

            if (res.ok) {
                toast.success(`${selectedLeadIds.length} leads assigned`, { id: tid });
                setSelectedLeadIds([]);
                setBulkAssignStaff("");
                fetchDomainData(data.page, pageSize);
            } else {
                const error = await res.json().catch(() => ({}));
                toast.error(error.msg || "Bulk assignment failed", { id: tid });
            }
        } catch {
            toast.error("Bulk assignment failed", { id: tid });
        }
    };
    const bulkUpdatePipeline = async () => {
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

        const tid = toast.loading(`Updating ${selectedLeadIds.length} lead(s) to ${status}...`);
        
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/bulk-pipeline-status`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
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
                
                toast.loading(`Uploading document for ${selectedLeadIds.length} candidate(s)...`, { id: tid });
                
                for (const leadId of selectedLeadIds) {
                    const formData = new FormData();
                    formData.append('file', file);
                    formData.append('category', docCategory);
                    formData.append('remarks', remarks || `Document uploaded during pipeline update to ${status}`);
                    
                    await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/documents/upload`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${localStorage.getItem('token')}`
                        },
                        body: formData
                    });
                }
            }

            toast.success(`${selectedLeadIds.length} leads updated successfully`, { id: tid });
            setSelectedLeadIds([]);
            setBulkPipelineStatus("");
            setPipelineModalState({ ...pipelineModalState, show: false });
            fetchDomainData(data.page, pageSize);
        } catch (err) {
            toast.error(err.message || "Bulk update failed", { id: tid });
        }
    };

    const exportLeadsExcel = async () => {
        const confirmed = await confirmToast("Export current table to Excel?", "Export");
        if (!confirmed) return;
        const assignedHeader = isStaffTier ? "Assigned By" : "Assigned To";
        const columns = [
            { header: "Lead ID", accessor: (l) => l.id },
            { header: "Lead Code", accessor: (l) => l.lead_code || "" },
            { header: "Candidate", accessor: (l) => l.student_name || "" },
            { header: "Email", accessor: (l) => l.email || "" },
            { header: "Phone", accessor: (l) => l.phone || "" },
            { header: "Category", accessor: (l) => l.category || "" },
            { header: "Interest", accessor: (l) => l.interested_in || "" },
            { header: assignedHeader, accessor: (l) => (isStaffTier ? l.assigned_by_name : l.assigned_to_name) || "" },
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
                    actionType: "Excel Data Export (Domain Leads)",
                    details: `User exported leads for domain '${domain}' (${filteredLeads?.length || 0} leads total).`
                }),
            });
        } catch (err) {
            console.error("Failed to log export security violation:", err);
        }

        await exportToExcel("domain-leads.xlsx", columns, filteredLeads);
    };
    if (loading && data.leads.length === 0) {
        return <LoadingScreen message={`Loading ${domain} leads...`} fullPage={false} />;
    }

    const viewTitleMap = {
        all: 'All Enquiries',
        'lead-status': 'All Confirmed Leads Status',
        waiting: 'Waiting for Confirmation',
        payment: 'All Enrolled Status',
        dropped: 'All Dropped Leads',
        invalid: 'All Not Interested Enquiries',
    };
    const activeViewTitle = viewTitleMap[viewMode] || viewTitleMap.all;

    const SortHeader = ({ label, sortKey, className = "" }) => {
        const isActive = sortBy === sortKey;
        return (
            <th
                className={`p-4 border-r border-slate-100 cursor-pointer hover:bg-slate-100 transition-colors ${className}`}
                onClick={() => {
                    if (isActive) {
                        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                    } else {
                        setSortBy(sortKey);
                        setSortOrder('desc');
                    }
                    fetchDomainData(1);
                }}
            >
                <div className="flex items-center gap-1.5">
                    {label}
                    <div className="flex flex-col -gap-1">
                        <ChevronUp size={10} className={isActive && sortOrder === 'asc' ? "text-blue-600" : "text-slate-300"} />
                        <ChevronDown size={10} className={isActive && sortOrder === 'desc' ? "text-blue-600" : "text-slate-300"} />
                    </div>
                </div>
            </th>
        );
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div>
                    <h2 className="font-black text-red-600 uppercase tracking-tighter text-xl leading-none">
                        {(() => {
                            const isAgent = user?.user_type === 'AGENT' || String(user?.role || '').toLowerCase().includes('agent');
                            if (isAgent && user?.company_name && typeof domain === 'string') {
                                return domain.replace(/^(Bluestone|BGOI)\s+/i, `${user.company_name} `).trim();
                            }
                            return domain;
                        })()}
                    </h2>
                    <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-widest">{activeViewTitle}</p>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                    <div className="flex-1 min-w-[140px]">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Search Candidates</label>
                        <div className="relative group">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={14} />
                            <input
                                type="text"
                                placeholder="Name, Phone, Email, Code..."
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-9 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            {searchTerm && (
                                <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                                    <X size={14} />
                                </button>
                            )}
                        </div>
                    </div>

                    {isSuperAdmin && (
                        <div className="flex-1 min-w-[140px]">
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Source Type</label>
                            <div className="relative group">
                                <TrendingUp className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={14} />
                                <select
                                    value={sourceTypeFilter}
                                    onChange={(e) => {
                                        setSourceTypeFilter(e.target.value);
                                        if (e.target.value !== 'Agent') setCompanyFilter('All');
                                    }}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-9 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all appearance-none cursor-pointer uppercase tracking-wider"
                                >
                                    <option value="All">All Sources</option>
                                    <option value="Own">Own</option>
                                    <option value="Agent">Agent</option>
                                    <option value="Franchise">Franchise</option>
                                    <option value="College Contacts">College Contacts</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                            </div>
                        </div>
                    )}

                    {isSuperAdmin && sourceTypeFilter === 'Agent' && (
                        <div className="flex-1 min-w-[140px] animate-in fade-in slide-in-from-left-2 duration-300">
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Company</label>
                            <div className="relative group">
                                <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors" size={14} />
                                <select
                                    value={companyFilter}
                                    onChange={(e) => setCompanyFilter(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-9 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 ring-orange-500/20 focus:border-orange-500 transition-all appearance-none cursor-pointer"
                                >
                                    <option value="All">All Companies</option>
                                    {agentCompanies.map(c => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                            </div>
                        </div>
                    )}

                    {/* CATEGORY FILTER */}
                    <div className="flex-1 min-w-[140px]">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Category</label>
                        <div className="relative group">
                            <select
                                value={categoryFilter}
                                onChange={(e) => {
                                    setCategoryFilter(e.target.value);
                                    setInterestFilter('All');
                                }}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all appearance-none cursor-pointer"
                            >
                                <option value="All">All Categories</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.category_name}>
                                        {cat.category_name}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                        </div>
                    </div>

                    {/* INTEREST FILTER */}
                    <div className="flex-1 min-w-[140px]">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Interest</label>
                        <div className="relative group">
                            <select
                                value={interestFilter}
                                onChange={(e) => setInterestFilter(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all appearance-none cursor-pointer"
                            >
                                <option value="All">All Interests</option>
                                {(() => {
                                    const interests = categories
                                        .filter(c => categoryFilter === 'All' || c.category_name === categoryFilter)
                                        .flatMap(c => c.values || []);

                                    // Deduplicate by sub_value string
                                    const uniqueInterests = [];
                                    const seen = new Set();
                                    interests.forEach(val => {
                                        if (!seen.has(val.sub_value)) {
                                            seen.add(val.sub_value);
                                            uniqueInterests.push(val);
                                        }
                                    });

                                    uniqueInterests.sort((a, b) =>
                                        (a.sub_value || "").localeCompare(b.sub_value || "")
                                    );

                                    return uniqueInterests.map(val => (
                                        <option key={val.id} value={val.sub_value}>
                                            {val.sub_value}
                                        </option>
                                    ));
                                })()}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                        </div>
                    </div>

                    <div className="flex-1 min-w-[140px]">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Source</label>
                        <div className="relative group">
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
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all appearance-none cursor-pointer"
                            >
                                <option value="All">All Sources</option>
                                {STATIC_SOURCES.map(s => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                                <option value="__CUSTOM__">Custom Source</option>
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                        </div>
                        {isCustomFilter && (
                            <div className="relative mt-1.5 flex items-center gap-1">
                                <input
                                    type="text"
                                    value={sourceFilter === 'All' ? '' : sourceFilter}
                                    onChange={(e) => setSourceFilter(e.target.value || 'All')}
                                    placeholder="Type custom source..."
                                    className="w-full bg-white border border-blue-400 rounded-xl px-2.5 py-1 text-xs font-semibold text-slate-700 outline-none focus:ring-2 ring-blue-500/20"
                                    autoFocus
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsCustomFilter(false);
                                        setSourceFilter('All');
                                    }}
                                    className="px-2 py-1 text-[10px] font-bold text-slate-500 hover:text-red-500 bg-slate-100 hover:bg-red-50 rounded-lg border border-slate-200 transition-colors"
                                    title="Clear custom filter"
                                >
                                    ✕
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="flex-1 min-w-[140px]">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Assigned To</label>
                        <div className="relative group">
                            <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={14} />
                            <select
                                value={assignedTo}
                                onChange={(e) => setAssignedTo(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-9 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all appearance-none cursor-pointer"
                            >
                                <option value="All">All Staff</option>
                                <option value={user.id}>{user.name} (Self)</option>
                                {staffList.map(s => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                        </div>
                    </div>

                    <div className="flex-1 min-w-[140px]">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Start Date</label>
                        <div className="relative group">
                            <input
                                type="date"
                                value={drillStartDate || ''}
                                onChange={(e) => setDrillStartDate(e.target.value || null)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                        </div>
                    </div>
                    <div className="flex-1 min-w-[140px]">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">End Date</label>
                        <div className="relative group">
                            <input
                                type="date"
                                value={drillEndDate || ''}
                                onChange={(e) => setDrillEndDate(e.target.value || null)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2 h-[34px] ml-auto">
                        {domain?.toLowerCase().includes('overseas') && viewMode === 'payment' && (
                            <button
                                onClick={() => setTableDisplayMode(tableDisplayMode === 'enquiries' ? 'applications' : 'enquiries')}
                                className={`px-4 py-2 h-full rounded-xl text-xs font-bold transition-colors shadow-sm ${tableDisplayMode === 'applications' ? 'bg-amber-600 text-white hover:bg-amber-700' : 'bg-orange-600 text-white hover:bg-orange-700'}`}
                            >
                                {tableDisplayMode === 'enquiries' ? 'View Applications' : 'View Enquiries'}
                            </button>
                        )}
                        <button
                            onClick={resetFilters}
                            className="px-4 py-2 h-full bg-red-50 text-red-600 rounded-xl hover:bg-red-100 text-xs font-bold transition-colors"
                        >
                            Reset
                        </button>
                        <button
                            onClick={() => fetchDomainData(data.page)}
                            className="p-2 h-full bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors flex items-center justify-center w-[34px]"
                        >
                            <RefreshCcw size={16} className={loading ? "animate-spin" : ""} />
                        </button>
                    </div>
                </div>
            </div>

            {/* COMPANY TABS FOR LEAD CENTER */}
            {String(domain || '').toLowerCase() === 'lead center' && isSuperAdmin && agentCompanies.length > 0 && (
                <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm overflow-x-auto no-scrollbar">
                    <div className="flex items-center gap-2 min-w-max">
                        {agentCompanies.map(comp => (
                            <button
                                key={comp}
                                onClick={() => setCompanyFilter(comp)}
                                className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${companyFilter === comp
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                                    : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                                    }`}
                            >
                                {comp}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="flex items-center justify-between mb-2 px-1">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>Show</span>
                    <select
                        value={pageSizeValue}
                        onChange={(e) => handlePageSizeChange(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                        className="bg-white border border-slate-200 rounded px-2 py-1 outline-none focus:ring-2 ring-blue-500/20 cursor-pointer"
                    >
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                        <option value="all">Show All</option>
                    </select>
                    <span>Entries per page</span>
                </div>
                <div className="flex items-center gap-2">
                    {isSuperAdmin && (
                        <button
                            type="button"
                            onClick={bulkDeleteLeads}
                            disabled={selectedLeadIds.length === 0}
                            className="px-1.5 py-1.5 rounded-lg text-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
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
                    {selectedLeadIds.length > 0 && domain?.toLowerCase().includes('overseas') && (
                        <div className="flex items-center gap-1 bg-purple-50 p-1 rounded-lg border border-purple-100 animate-in fade-in slide-in-from-left-2 duration-200">
                            <select
                                value={bulkPipelineStatus}
                                onChange={(e) => setBulkPipelineStatus(e.target.value)}
                                className="text-[10px] font-bold bg-white border border-slate-200 rounded px-2 py-1.5 outline-none focus:ring-2 ring-purple-500/20 w-32"
                            >
                                <option value="">Update Pipeline...</option>
                                <option value="Document Collection">Document Collection</option>
                                <option value="University Applied">University Applied</option>
                                <option value="Offer Received">Offer Received</option>
                                <option value="CAS / I-20 Processing">CAS / I-20 Processing</option>
                                <option value="Visa Processing">Visa Processing</option>
                                <option value="Visa Approved">Visa Approved</option>
                                <option value="Completed">Completed</option>
                                <option value="Enrolled">Enrolled</option>
                            </select>
                            <button
                                onClick={bulkUpdatePipeline}
                                disabled={!bulkPipelineStatus}
                                className="bg-purple-600 text-white text-[10px] font-black uppercase px-3 py-1.5 rounded hover:bg-purple-700 disabled:opacity-50 transition-all flex items-center gap-1"
                            >
                                Update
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
                    <button
                        onClick={() => fetchDomainData(data.page, pageSize)}
                        className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                        title="Refresh Table"
                    >
                        <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
                    </button>
                    <div className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded">
                        SHOWING {filteredLeads.length} OF {data.total || 0} LEADS
                    </div>
                </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                {tableDisplayMode === 'applications' ? (
                    <OverseasApplicationTable 
                        leads={displayedLeads}
                        onEdit={handleEditLead}
                        onDelete={deleteLead}
                        onViewHistory={fetchLeadHistory}
                        onViewRemarks={fetchLeadRemarksHistory}
                        onComposeMail={openComposeMail}
                        navigate={navigate}
                        location={location}
                        selectedLeadSet={selectedLeadSet}
                        onToggleSelectLead={toggleSelectLead}
                        allVisibleSelected={allVisibleSelected}
                        onToggleSelectAllVisible={toggleSelectAllVisible}
                        isSuperAdmin={isSuperAdmin}
                    />
                ) : (
                <div className={`overflow-x-auto ${filteredLeads.length > 10 ? 'max-h-[70vh] overflow-y-auto' : ''}`}>
                    <table className="w-full text-left text-sm border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-200">
                            <tr className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                                <th className="p-2.5 border-r border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                                    <input
                                        type="checkbox"
                                        checked={allVisibleSelected}
                                        onChange={toggleSelectAllVisible}
                                        aria-label="Select all leads"
                                    />
                                </th>
                                <SortHeader label={domain.toLowerCase() === 'college contacts' ? "Name of the college" : "Candidate"} sortKey="student_name" className="!p-2.5 text-[10px]" />
                                <SortHeader label="Phone" sortKey="phone" className="!p-2.5 text-[10px]" />
                                <SortHeader label={domain.toLowerCase() === 'college contacts' ? "Purpose of visit" : "Category"} sortKey="category" className="!p-2.5 text-[10px]" />
                                <SortHeader label={domain.toLowerCase() === 'college contacts' ? "Mail id" : "Interest"} sortKey="interested_in" className="!p-2.5 text-[10px]" />

                                <SortHeader label="Source" sortKey="source" className="!p-2.5 text-[10px]" />
                                <th className="p-2.5 border-r border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                                    {isStaffTier ? 'Assigned By' : 'Assigned To'}
                                </th>
                                <th className="p-2.5 border-r border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-wider">Remarks</th>
                                <SortHeader label={isOverseasDomain ? 'Latest Update' : 'Date & Time'} sortKey={isOverseasDomain ? 'updated_at' : 'created_at'} className="!p-2.5 text-[10px]" />
                                <SortHeader label="Status" sortKey="status" className="!p-2.5 text-[10px]" />
                                <th className="p-2.5 text-center text-[10px] font-black text-slate-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredLeads.map(lead => (
                                <tr
                                    id={`lead-row-${lead.id}`}
                                    key={lead.id}
                                    className={`hover:bg-blue-50/30 transition-colors ${focusLeadId === lead.id ? 'bg-blue-50/50 ring-1 ring-blue-200' : ''
                                        }`}
                                >
                                    <td className="p-2.5 border-r border-slate-50">
                                        <input
                                            type="checkbox"
                                            checked={selectedLeadSet.has(lead.id)}
                                            onChange={() => toggleSelectLead(lead.id)}
                                            aria-label={`Select lead ${lead.student_name}`}
                                        />
                                    </td>
                                    <td className="p-2.5 border-r border-slate-50">
                                        <p className="font-bold text-slate-800 text-[11.5px] whitespace-normal break-words leading-tight">
                                            {lead.student_name} {lead.last_name || ''}
                                        </p>
                                        <p className="text-[10px] text-slate-400 whitespace-normal break-words mt-0.5">{lead.lead_code || `#${lead.id}`}</p>
                                    </td>
                                    <td className="p-2.5 text-[11px] font-medium text-slate-600 border-r border-slate-50 whitespace-normal">{lead.phone}</td>
                                    <td className="p-2.5 border-slate-50 border-r">
                                        <div className="whitespace-normal break-words text-[11px] font-bold text-slate-700 leading-tight">{lead.category || '-'}</div>
                                    </td>
                                    <td className="p-2.5 border-slate-50 border-r">
                                        <div className="whitespace-normal break-words text-[11px] font-bold text-blue-600 leading-tight">
                                            {domain.toLowerCase() === 'college contacts' ? (lead.email || '-') : (lead.interested_in || '-')}
                                        </div>
                                    </td>
                                    <td className="p-2.5 border-slate-50 border-r">
                                        <div className="whitespace-normal break-words text-[11px] font-bold text-slate-600 leading-tight">{lead.source || '-'}</div>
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
                                                        : staffList.find(s => s.id.toString() === e.target.value);
                                                    assignLead(lead.id, e.target.value, selectedStaff?.name);
                                                }}
                                            >
                                                <option value="">Select Staff</option>
                                                <option value={user.id}>{user.name} (Self)</option>
                                                {staffList.map(s => (
                                                    <option key={s.id} value={s.id}>{s.name}</option>
                                                ))}
                                            </select>
                                        )}
                                    </td>

                                    <td
                                        className="p-2.5 border-r border-slate-50 min-w-[150px] cursor-pointer group"
                                        onClick={() => fetchLeadRemarksHistory(lead.id, lead.student_name)}
                                    >
                                        <p className="text-[11px] text-slate-600 whitespace-normal break-words leading-tight line-clamp-2 group-hover:text-blue-600 transition-colors" title="Click to view full remarks history">
                                            {lead.latest_remark_subject || lead.remarks || "-"}
                                        </p>
                                    </td>
                                    <td className="p-2.5 text-slate-500 text-[10px] font-bold border-r border-slate-50 leading-tight">
                                        {formatToLocalDateTime(lead.updated_at || lead.latest_remark_at || lead.created_at)}
                                    </td>
                                    <td className="p-2.5 border-r border-slate-50">
                                        <select
                                            value={lead.status || lead.primary_status || ''}
                                            onChange={(e) => updateStatus(lead.id, e.target.value, null, lead.student_name)}
                                            className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded border border-transparent outline-none cursor-pointer w-fit ${getStatusStyle(lead.status)}`}
                                        >
                                        {domain.toLowerCase() === 'franchise' || domain.toLowerCase() === 'college contacts' ? (
                                            <>
                                                <option value="New">New</option>
                                                <option value="Contacted">Contacted</option>
                                                <option value="Waiting for Confirmation">Waiting for Confirmation</option>
                                                <option value="Confirmed">Confirmed</option>
                                                <option value="Interested">Interested</option>
                                                <option value="Not Interested">Not Interested</option>
                                                <option value="Dropped">Dropped</option>
                                            </>
                                        ) : (
                                            <>
                                                <option value="New">New</option>
                                                <option value="Follow Up">Confirmed Leads</option>
                                                <option value="Waiting for Confirmation">Waiting for Confirmation</option>
                                                <option value="Enrolled">Enrolled</option>
                                                <option value="Dropped">Dropped</option>
                                                <option value="Not Interested">Not Interested</option>
                                            </>
                                        )}
                                        </select>
                                    </td>
                                    <td className="p-2.5">
                                        <div className="flex items-center justify-center gap-1.5">
                                            <button
                                                onClick={() => navigate(`/portal/domain/${location.pathname.split('/').pop()}/lead/${lead.id}`)}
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
                            ))}
                        </tbody>
                    </table>
                </div>
                )}
                <Pagination
                    stats={{
                        currentPage: data.page,
                        totalPages: data.totalPages
                    }}
                    onPageChange={(newPage) => fetchDomainData(newPage, pageSize)}
                    pageSize={pageSize}
                    pageSizeValue={pageSizeValue}
                    onPageSizeChange={handlePageSizeChange}
                    pageSizeOptions={[10, 20, 50, 100, 'all']}
                />
            </div>
            {/* MODALS MOVED OUTSIDE THE TABLE LOOP FOR CORRECT RENDERING */}
            {isEditModalOpen && selectedLead && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[1000] p-2 sm:p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] shadow-2xl overflow-hidden flex flex-col">
                        <div className="p-4 sm:p-6 border-b bg-slate-50 flex justify-between items-center">
                            <h3 className="font-black text-slate-800 uppercase tracking-tight text-sm sm:text-base">Edit Lead Details</h3>
                            <button onClick={() => setIsEditModalOpen(false)} className="p-1 rounded-full hover:bg-slate-200 transition-colors"><X size={20} /></button>
                        </div>

                        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase">{domain.toLowerCase() === 'college contacts' ? 'Name of the college' : 'Student Name'}</label>
                                <input
                                    className="w-full p-2 border rounded-lg text-sm outline-none focus:ring-2 ring-blue-500/20"
                                    value={selectedLead.student_name}
                                    onChange={(e) => setSelectedLead({ ...selectedLead, student_name: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase">{domain.toLowerCase() === 'college contacts' ? 'Mail ID' : 'Email'}</label>
                                    <input
                                        className="w-full p-2 border rounded-lg text-sm"
                                        value={selectedLead.email}
                                        onChange={(e) => setSelectedLead({ ...selectedLead, email: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase">Phone</label>
                                    <input
                                        className="w-full p-2 border rounded-lg text-sm"
                                        value={selectedLead.phone}
                                        onChange={(e) => setSelectedLead({ ...selectedLead, phone: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase">{domain.toLowerCase() === 'college contacts' ? 'Purpose of visit' : 'Category'}</label>
                                    <select
                                        className="w-full p-2 border rounded-lg text-sm bg-white"
                                        value={selectedLead.category || ''}
                                        onChange={(e) =>
                                            setSelectedLead({
                                                ...selectedLead,
                                                category: e.target.value,
                                                interested_in: ''
                                            })
                                        }
                                    >
                                        <option value="">Select Category</option>
                                        {categories.map((c) => (
                                            <option key={c.id} value={c.category_name}>
                                                {c.category_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase">{domain.toLowerCase() === 'college contacts' ? 'Purpose of visit' : 'Interested In'}</label>
                                    <select
                                        className="w-full p-2 border rounded-lg text-sm bg-white"
                                        value={selectedLead.interested_in || ''}
                                        onChange={(e) => setSelectedLead({ ...selectedLead, interested_in: e.target.value })}
                                    >
                                        <option value="">Select Interest</option>
                                        {categories
                                            .find(c => c.category_name === selectedLead.category)
                                            ?.values?.map(v => (
                                                <option key={v.id} value={v.sub_value}>
                                                    {v.sub_value}
                                                </option>
                                            ))}
                                    </select>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase">Source</label>
                                <SourceSelect
                                    value={selectedLead.source || ''}
                                    onChange={(src) => setSelectedLead({ ...selectedLead, source: src })}
                                    placeholder="Select Source (e.g. Meta, Google)"
                                    selectClassName="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer"
                                    inputClassName="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 ring-blue-500/20 focus:border-blue-500 transition-all mt-1.5"
                                />
                            </div>
                            
                            {domain?.toLowerCase().includes('overseas') && (
                                <>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                                </>
                            )}
                            
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase">Remarks</label>
                                <input
                                    className="w-full p-2 border rounded-lg text-sm"
                                    value={selectedLead.remarks || ''}
                                    onChange={(e) => setSelectedLead({ ...selectedLead, remarks: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="p-4 sm:p-6 bg-slate-50 border-t flex flex-col sm:flex-row gap-3">
                            <button
                                onClick={saveLeadEdit}
                                className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl font-bold hover:bg-blue-700 transition-all"
                            >
                                SAVE CHANGES
                            </button>
                            <button
                                onClick={() => setIsEditModalOpen(false)}
                                className="flex-1 bg-white border border-slate-200 py-2.5 rounded-xl font-bold text-slate-600"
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
                                        <span className="text-blue-600">{h.action_type || 'UPDATE'} by: {h.changed_by}</span>
                                        <span>{new Date(h.changed_at).toLocaleString()}</span>
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-black uppercase mb-1">{h.field_name || 'details'}</p>
                                    <p className="text-sm text-slate-700 leading-relaxed font-medium">
                                        <span className="text-slate-400">From:</span> {h.old_value || '-'}
                                    </p>
                                    <p className="text-sm text-slate-700 leading-relaxed font-medium">
                                        <span className="text-slate-400">To:</span> {h.new_value || '-'}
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
                                                         {new Date(r.date).toLocaleString('en-GB', {
                                                             day: '2-digit',
                                                             month: '2-digit',
                                                             year: 'numeric',
                                                             hour: '2-digit',
                                                             minute: '2-digit',
                                                             second: '2-digit',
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
                                                         <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                                             r.type === 'Message' 
                                                                 ? 'bg-blue-50 text-blue-600 border border-blue-100' 
                                                                 : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                                                         }`}>
                                                             {r.type === 'Message' ? 'Mail Send' : 'Update'}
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
                                                                                  className={`flex items-center justify-between p-1.5 rounded-lg border transition-all ${
                                                                                      (composerDraft.systemRecipientIds || []).includes(email.id)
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
                                                                                  className={`flex items-center justify-between p-1.5 rounded-lg border transition-all ${
                                                                                      (composerDraft.agentRecipientIds || []).includes(email.id)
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
                                                                                  className={`flex items-center justify-between p-1.5 rounded-lg border transition-all ${
                                                                                      composerDraft.recipientUserIds.includes(Number(s.id))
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
};
const getStatusStyle = (status) => {
    switch (status) {
        case 'New': return 'bg-blue-100 text-blue-700';
        case 'Follow Up': return 'bg-orange-100 text-orange-700';
        case 'Waiting for Confirmation': return 'bg-amber-100 text-amber-700';
        case 'Enrolled': return 'bg-green-100 text-green-700';
        case 'Dropped': return 'bg-slate-200 text-slate-700';
        case 'Invalid': return 'bg-red-100 text-red-700';
        case 'Contacted': return 'bg-indigo-100 text-indigo-700';
        case 'Confirmed': return 'bg-emerald-100 text-emerald-700';
        case 'Interested': return 'bg-purple-100 text-purple-700';
        case 'Not Interested': return 'bg-rose-100 text-rose-700';
        default: return 'bg-slate-100 text-slate-700';
    }
};
export default DomainPage;
