import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
    Users, PhoneCall, GraduationCap, XCircle,
    AlertCircle,
    Calendar, Filter, RefreshCcw,
    ChevronUp, ChevronDown, BarChart3, TrendingUp, UserX, CheckCircle2
} from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    Legend
} from 'recharts';
import LoadingScreen from '../Layout/LoadingScreen';
import Pagination from '../Layout/Pagination';
import { API_BASE_URL_PORTAL } from '../../../apiConfig';
import SEO from '../../SEO';

const Dashboard = ({ user, onLeadClick }) => {
    const navigate = useNavigate();

    const [stats, setStats] = useState({
        totalEnquiry: 0, totalFollowup: 0, totalEnrolled: 0,
        totalPending: 0,
        totalInvalid: 0,
        totalDropped: 0,
        totalProcessed: 0,
        withCasTeam: 0,
        totalCompleted: 0,
        todayEnquiry: 0, todayFollowup: 0, todayEnrolled: 0,
        todayPending: 0,
        todayInvalid: 0,
        todayDropped: 0,
        todayProcessed: 0,
        todayCasTeam: 0,
        todayCompleted: 0,
        totalContacted: 0, totalConfirmed: 0, totalInterested: 0, totalNotInterested: 0, totalNew: 0,
        todayContacted: 0, todayConfirmed: 0, todayInterested: 0, todayNotInterested: 0, todayNew: 0
    });
    const [todayLeads, setTodayLeads] = useState([]);
    const [statusLeads, setStatusLeads] = useState([]);
    const [domains, setDomains] = useState([]);
    const { globalActiveDomain } = useOutletContext() || { globalActiveDomain: 'All' };
    const [localFilter, setLocalFilter] = useState('All');
    const [appliedLocalFilter, setAppliedLocalFilter] = useState('All');
    const globalFilter = globalActiveDomain === 'All' ? localFilter : globalActiveDomain;
    const appliedGlobalFilter = globalActiveDomain === 'All' ? appliedLocalFilter : globalActiveDomain;
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [hasInitialLoaded, setHasInitialLoaded] = useState(false);
    const [allStaff, setAllStaff] = useState([]);
    const [selectedStaffId, setSelectedStaffId] = useState('All');
    const [sourceTypeFilter, setSourceTypeFilter] = useState('All');
    const [appliedSourceTypeFilter, setAppliedSourceTypeFilter] = useState('All');
    const [companyFilter, setCompanyFilter] = useState('All');
    const [appliedCompanyFilter, setAppliedCompanyFilter] = useState('All');
    const [agentCompanies, setAgentCompanies] = useState([]);
    const [financialStats, setFinancialStats] = useState([]);
    const [isFinExpanded, setIsFinExpanded] = useState(true);
    const [finLeadsModal, setFinLeadsModal] = useState(false);
    const [finLeadsDomain, setFinLeadsDomain] = useState('All');
    const [finLeadsPayFilter, setFinLeadsPayFilter] = useState('All');
    const [finLeadsData, setFinLeadsData] = useState([]);
    const [finLeadsTotal, setFinLeadsTotal] = useState(0);
    const [finLeadsPage, setFinLeadsPage] = useState(1);
    const [finLeadsLoading, setFinLeadsLoading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const FIN_LEADS_LIMIT = 20;

    // Helper to get today's date in IST (YYYY-MM-DD)
    const getISTDateStr = () => {
        try {
            return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
        } catch (e) {
            // Fallback for older browsers
            return new Date().toISOString().split('T')[0];
        }
    };

    const istToday = getISTDateStr();

    // Financial Analytics Timeframe States
    const [finTimeframe, setFinTimeframe] = useState('all');
    const [finDate, setFinDate] = useState(istToday);
    const [finStartDate, setFinStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 30);
        return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    });
    const [finEndDate, setFinEndDate] = useState(istToday);

    const [trendRange, setTrendRange] = useState('day');
    const [trendData, setTrendData] = useState([]);
    const [isTrendLoading, setIsTrendLoading] = useState(false);
    const [trendStartDate, setTrendStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 7);
        return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    });
    const [trendEndDate, setTrendEndDate] = useState(istToday);
    const [trendHistoryDate, setTrendHistoryDate] = useState(istToday);
    const [trendStatus, setTrendStatus] = useState('All');

    // --- Applied States (The actual filters sent to API) ---
    const [appliedTrendRange, setAppliedTrendRange] = useState('day');
    const [appliedTrendHistoryDate, setAppliedTrendHistoryDate] = useState(istToday);
    const [appliedTrendStartDate, setAppliedTrendStartDate] = useState(trendStartDate);
    const [appliedTrendEndDate, setAppliedTrendEndDate] = useState(istToday);
    const [appliedStaffId, setAppliedStaffId] = useState('All');
    // Global filter already has appliedGlobalFilter state
    // Source/Company filters also have applied states above

    // Pagination States
    const [todayPage, setTodayPage] = useState(1);
    const [todayLimit, setTodayLimit] = useState(5);

    const [statusPage, setStatusPage] = useState(1);
    const [statusLimit, setStatusLimit] = useState(5);
    const AUTO_REFRESH_MS = 300000; // Updated from 30s to 5m to prevent DB exhaust

    // Visibility States
    const [isStatsExpanded, setIsStatsExpanded] = useState(true);
    const [isGraphExpanded, setIsGraphExpanded] = useState(false);
    const [isTablesExpanded, setIsTablesExpanded] = useState(true);

    const getTier = (u) => {
        if (u?.tier) return u.tier;
        const r = u?.role || '';
        if (['Main Admin', 'MD', 'GM', 'Super Admin'].includes(r)) return 'SUPER_ADMIN';
        if (['TL', 'Coordinator', 'Head', 'Admin'].includes(r)) return 'ADMIN';
        return 'STAFF';
    };
    const isSuperAdmin = getTier(user) === 'SUPER_ADMIN';
    const isAdminTier = getTier(user) === 'ADMIN' || isSuperAdmin;
    const isStaffUser = getTier(user) === 'STAFF';
    const isAgent = user?.user_type === 'AGENT' || String(user?.role || '').toLowerCase().includes('agent');

    const getUserDomains = (domainStr) => {
        if (!domainStr) return [];
        return domainStr.split(',').map(d => d.trim()).filter(Boolean);
    };
    const userDomainsList = getUserDomains(user?.domain);
    const hasMultipleDomains = userDomainsList.length > 1;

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

    const handleLeadClick = (lead) => {
        const leadDomain =
            lead?.domain ||
            lead?.domain_name ||
            lead?.domainName ||
            user?.domain ||
            '';
        if (!lead?.id) return;

        const leadCode = lead.lead_code || lead.id;

        if (String(leadDomain).toLowerCase().trim() === 'bgi') {
            navigate('/portal/bgi/all-enquiry', {
                state: {
                    focusLeadId: lead.id,
                    focusLeadCode: leadCode
                }
            });
        } else {
            const slug = getSlug(leadDomain);
            const status = String(lead.status || '').trim();
            const statusLower = status.toLowerCase();
            
            let viewQuery = '?view=all';
            const overseasApplicationStatuses = [
                'enrolled', 'visa approved', 'visa processing', 'offer received', 
                'university applied', 'cas / i-20 processing', 'document collection'
            ];

            if (overseasApplicationStatuses.includes(statusLower)) {
                viewQuery = `?view=payment&status=${encodeURIComponent(status)}`;
            } else if (statusLower.includes('waiting')) {
                viewQuery = '?view=waiting';
            } else if (statusLower === 'dropped') {
                viewQuery = '?view=dropped';
            } else if (statusLower === 'invalid' || statusLower === 'not interested') {
                viewQuery = '?view=invalid';
            } else if (['follow up', 'contacted', 'confirmed', 'interested'].includes(statusLower)) {
                viewQuery = `?view=lead-status&status=${encodeURIComponent(status)}`;
            } else if (statusLower === 'new') {
                viewQuery = '?view=all&status=New';
            } else {
                viewQuery = `?view=all&status=All`;
            }

            navigate(`/portal/domain/${slug}${viewQuery}`, {
                state: { 
                    focusLeadId: lead.id,
                    focusLeadCode: leadCode 
                },
            });
        }
    };

    const handleCardClick = (cardType, isPeriodPerformance = false) => {
        // 1. Determine if we use the Global BGI route or a specific Domain route
        const specificDomainSelected = appliedGlobalFilter && appliedGlobalFilter !== 'All';
        const useGlobalBgi = !specificDomainSelected && (isSuperAdmin || (isAdminTier && hasMultipleDomains) || (isStaffUser && userDomainsList.length > 1));
        
        const activeDomain = specificDomainSelected ? appliedGlobalFilter : user.domain;
        const slug = getSlug(activeDomain);

        // 2. Build common query params
        // Don't need domainParam if we're going to a specific domain page, but BGI global needs it
        const domainParam = useGlobalBgi && appliedGlobalFilter !== 'All'
            ? `domain=${encodeURIComponent(appliedGlobalFilter)}`
            : '';
        const staffParam = appliedStaffId && appliedStaffId !== 'All'
            ? `assignedTo=${encodeURIComponent(appliedStaffId)}`
            : '';
        const sourceParam = appliedSourceTypeFilter && appliedSourceTypeFilter !== 'All'
            ? `source_type=${encodeURIComponent(appliedSourceTypeFilter)}`
            : '';
        const companyParam = appliedCompanyFilter && appliedCompanyFilter !== 'All'
            ? `company_name=${encodeURIComponent(appliedCompanyFilter)}`
            : '';

        // 3. Add Period Filters
        let periodParams = '';
        if (isPeriodPerformance) {
            if (appliedTrendRange === 'day') {
                if (appliedTrendHistoryDate === istToday) {
                    periodParams = 'today=1';
                } else {
                    periodParams = `date=${appliedTrendHistoryDate}`;
                }
            } else if (appliedTrendRange === 'custom') {
                periodParams = `startDate=${appliedTrendStartDate}&endDate=${appliedTrendEndDate}`;
            } else {
                const today = new Date(istToday);
                let start = new Date(istToday);
                if (appliedTrendRange === 'week') start.setDate(today.getDate() - 7);
                else if (appliedTrendRange === 'month') start.setDate(today.getDate() - 30);
                else if (appliedTrendRange === 'year') start.setDate(today.getDate() - 365);
                
                const startStr = start.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
                periodParams = `startDate=${startStr}&endDate=${istToday}`;
            }
        }

        const buildQuery = (existingParams = []) => {
            const all = [...existingParams, domainParam, staffParam, sourceParam, companyParam, periodParams].filter(Boolean).join('&');
            return all ? `?${all}` : '';
        };

        // 4. Navigate based on Route Type
        if (useGlobalBgi) {
            if (cardType === 'totalEnquiry') navigate(`/portal/bgi/all-enquiry${buildQuery()}`);
            else if (cardType === 'totalFollowup') navigate(`/portal/bgi/lead-status${buildQuery()}`);
            else if (cardType === 'totalEnrolled') navigate(`/portal/bgi/payment-status${buildQuery()}`);
            else if (cardType === 'totalCompleted') navigate(`/portal/bgi/all-enquiry${buildQuery()}`);
            else if (cardType === 'totalPending') navigate(`/portal/bgi/waiting-confirmation${buildQuery()}`);
            else if (cardType === 'totalInvalid') navigate(`/portal/bgi/invalid-enquiries${buildQuery()}`);
            else if (cardType === 'totalDropped') navigate(`/portal/bgi/dropped-leads${buildQuery()}`);
        } else {
            // Single Domain or Specific Domain Selected
            let view = 'all';
            let extraStatus = '';
            if (cardType === 'totalFollowup') view = 'lead-status';
            else if (cardType === 'totalEnrolled') view = 'payment';
            else if (cardType === 'totalProcessed') { view = 'payment'; extraStatus = '&pipeline_status=processed'; }
            else if (cardType === 'withCasTeam') { view = 'payment'; extraStatus = '&pipeline_status=cas_team'; }
            else if (cardType === 'totalCompleted') { view = 'payment'; extraStatus = '&pipeline_status=completed'; }
            else if (cardType === 'totalPending') view = 'waiting';
            else if (cardType === 'totalInvalid') view = 'invalid';
            else if (cardType === 'totalDropped') view = 'dropped';
            else if (cardType === 'totalNew') { view = 'lead-status'; extraStatus = '&status=New'; }
            else if (cardType === 'totalContacted') { view = 'lead-status'; extraStatus = '&status=Contacted'; }
            else if (cardType === 'totalConfirmed') { view = 'lead-status'; extraStatus = '&status=Confirmed'; }
            else if (cardType === 'totalInterested') { view = 'lead-status'; extraStatus = '&status=Interested'; }
            else if (cardType === 'totalNotInterested') { view = 'lead-status'; extraStatus = '&status=Not Interested'; }

            navigate(`/portal/domain/${slug}${buildQuery(['view=' + view + extraStatus])}`);
        }
    };

    const fetchListLeads = useCallback(async (type, domain) => {
        try {
            const res = await fetch(`${API_BASE_URL_PORTAL}/api/dashboard/leads-filter?filterType=${type}&domain=${domain}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (res.status === 403) return console.error("Access Denied (403): Check permissions or token.");
            const data = await res.json();
            // Ensure we set an array even if API returns something else
            const leadsArray = Array.isArray(data) ? data : (data.leads || []);
            if (type === 'today') {
                setTodayLeads(leadsArray);
            } else if (type === 'updated') {
                setStatusLeads(leadsArray);
            }
        } catch (err) { console.error("Fetch Error:", err); }
    }, []);

    useEffect(() => {
        const fetchDomains = async () => {
            try {
                const res = await fetch(`${API_BASE_URL_PORTAL}/api/master/full-structure`, {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                });
                const json = await res.json();
                const domainNames = Array.isArray(json)
                    ? json
                        .map((d) => (typeof d === 'string' ? d : d?.name))
                        .filter(Boolean)
                    : [];

                if (isSuperAdmin) {
                    setDomains(domainNames);
                } else if (isAdminTier) {
                    // For Admin/Staff, only show domains they are assigned to
                    const filtered = domainNames.filter(d => userDomainsList.includes(d));
                    setDomains(filtered);
                }
            } catch (err) {
                console.error(err);
            }
        };
        fetchDomains();
    }, [isSuperAdmin, isAdminTier, hasMultipleDomains, user.domain]);

    useEffect(() => {
        if (isSuperAdmin) {
            const fetchAgentCompanies = async () => {
                try {
                    const res = await fetch(`${API_BASE_URL_PORTAL}/api/master/agent-companies`, {
                        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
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
        }
    }, [isSuperAdmin]);

    useEffect(() => {
        const fetchStaffList = async () => {
            if (!user) return; 
            try {
                const domainParam = (isSuperAdmin || hasMultipleDomains) ? appliedGlobalFilter : (user.domain || 'All');
                const sourceParam = sourceTypeFilter !== 'All' ? `&source_type=${encodeURIComponent(sourceTypeFilter)}` : '';
                const companyParam = companyFilter !== 'All' ? `&company_name=${encodeURIComponent(companyFilter)}` : '';
                
                const res = await fetch(`${API_BASE_URL_PORTAL}/api/dashboard/staff-list?domain=${encodeURIComponent(domainParam)}${sourceParam}${companyParam}`, {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                });
                const data = await res.json();
                setAllStaff(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error("Staff fetch error:", err);
            }
        };
        fetchStaffList();
    }, [isSuperAdmin, appliedGlobalFilter, user, hasMultipleDomains, sourceTypeFilter, companyFilter]);

    const fetchMetric = useCallback(async (timeframe, type, domain, staffId, date, startDate, endDate) => {
        try {
            let url = `${API_BASE_URL_PORTAL}/api/dashboard/stats/${timeframe}/${type}?domain=${domain}`;
            if (staffId && staffId !== 'All') url += `&userId=${staffId}`;
            if (timeframe === 'history' && date) url += `&date=${date}`;
            if (timeframe === 'custom' && startDate && endDate) url += `&startDate=${startDate}&endDate=${endDate}`;

            const res = await fetch(url, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const result = await res.json();
            return result.count || 0;
        } catch { return 0; }
    }, []);

    const fetchAllEnquiries = useCallback(async (domain, staffId) => {
        try {
            const params = new URLSearchParams({
                view: 'all',
                page: '1',
                limit: '5000',
                search: '',
                domain: domain || 'All',
                status: 'All',
                payment_status: 'All',
                invalid_reason: 'All',
                sort_by: 'created_at',
                sort_order: 'desc',
            });
            if (staffId && staffId !== 'All') params.append('assignedTo', staffId);

            const res = await fetch(`${API_BASE_URL_PORTAL}/api/bgi/leads?${params.toString()}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (!res.ok) return [];
            const json = await res.json();
            return Array.isArray(json.leads) ? json.leads : [];
        } catch {
            return [];
        }
    }, []);

    const refreshDashboardData = useCallback(async (manualTrigger = false) => {
        if (!hasInitialLoaded || manualTrigger) {
            if (!hasInitialLoaded) setIsLoading(true);
            else setIsRefreshing(true);
        }
        const domain = (isSuperAdmin || hasMultipleDomains) ? appliedGlobalFilter : user.domain;

        try {
            const dashboardTimeframe = appliedTrendRange === 'day'
                ? (appliedTrendHistoryDate === istToday ? 'today' : 'history')
                : appliedTrendRange;

            const statsParams = new URLSearchParams({
                domain: domain,
                userId: appliedStaffId,
                timeframe: dashboardTimeframe,
                date: appliedTrendHistoryDate,
                startDate: appliedTrendStartDate,
                endDate: appliedTrendEndDate,
                source_type: appliedSourceTypeFilter,
                company_name: appliedCompanyFilter
            });

            const statsRes = await fetch(`${API_BASE_URL_PORTAL}/api/dashboard/stats-bulk?${statsParams.toString()}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (!statsRes.ok) {
                console.error("Failed to fetch dashboard stats:", statsRes.status);
                return;
            }
            const statsData = await statsRes.json();
            if (!statsData || !statsData.totals || !statsData.periods) {
                console.error("Invalid stats data format received:", statsData);
                return;
            }

            const tEnrolled = statsData.totals.enrolled || 0;
            const tProcessed = statsData.totals.processed || 0;
            const tCasTeam = statsData.totals.cas_team || 0;
            const tCompleted = statsData.totals.completed || 0;

            const pEnrolled = statsData.periods.enrolled || 0;
            const pProcessed = statsData.periods.processed || 0;
            const pCasTeam = statsData.periods.cas_team || 0;
            const pCompleted = statsData.periods.completed || 0;

            setStats({
                totalEnquiry: statsData.totals.enquiry,
                totalFollowup: statsData.totals.followup,
                totalEnrolled: Math.max(0, tEnrolled - tProcessed),
                totalPending: statsData.totals.pending,
                totalInvalid: (statsData.totals.invalid || 0) + (statsData.totals.not_interested || 0),
                totalDropped: statsData.totals.dropped || 0,
                totalProcessed: Math.max(0, tProcessed - tCasTeam),
                withCasTeam: Math.max(0, tCasTeam - tCompleted),
                totalCompleted: tCompleted,
                todayEnquiry: statsData.periods.enquiry,
                todayFollowup: statsData.periods.followup,
                todayEnrolled: Math.max(0, pEnrolled - pProcessed),
                todayPending: statsData.periods.pending,
                todayInvalid: (statsData.periods.invalid || 0) + (statsData.periods.not_interested || 0),
                todayDropped: statsData.periods.dropped || 0,
                todayProcessed: Math.max(0, pProcessed - pCasTeam),
                todayCasTeam: Math.max(0, pCasTeam - pCompleted),
                todayCompleted: pCompleted,
                totalContacted: statsData.totals.contacted || 0,
                totalConfirmed: statsData.totals.confirmed || 0,
                totalInterested: statsData.totals.interested || 0,
                totalNotInterested: statsData.totals.not_interested || 0,
                totalNew: statsData.totals.new || 0,
                todayContacted: statsData.periods.contacted || 0,
                todayConfirmed: statsData.periods.confirmed || 0,
                todayInterested: statsData.periods.interested || 0,
                todayNotInterested: statsData.periods.not_interested || 0,
                todayNew: statsData.periods.new || 0,
            });

            const listParams = new URLSearchParams({
                filterType: 'today',
                domain: domain,
                timeframe: dashboardTimeframe,
                date: appliedTrendHistoryDate,
                startDate: appliedTrendStartDate,
                endDate: appliedTrendEndDate,
                source_type: appliedSourceTypeFilter,
                company_name: appliedCompanyFilter
            });
            if (appliedStaffId && appliedStaffId !== 'All') listParams.append('userId', appliedStaffId);

            const listRes = await fetch(`${API_BASE_URL_PORTAL}/api/dashboard/leads-filter?${listParams.toString()}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const listData = await listRes.json();
            setTodayLeads(Array.isArray(listData) ? listData : []);

            const statusParams = new URLSearchParams({
                filterType: 'updated',
                domain: domain,
                timeframe: dashboardTimeframe,
                date: appliedTrendHistoryDate,
                startDate: appliedTrendStartDate,
                endDate: appliedTrendEndDate,
                source_type: appliedSourceTypeFilter,
                company_name: appliedCompanyFilter
            });
            if (appliedStaffId && appliedStaffId !== 'All') statusParams.append('userId', appliedStaffId);

            const statusRes = await fetch(`${API_BASE_URL_PORTAL}/api/dashboard/leads-filter?${statusParams.toString()}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const statusData = await statusRes.json();
            setStatusLeads(Array.isArray(statusData) ? statusData : []);

            // Fetch domain-wise financial analytics (Super Admin only)
            if (isSuperAdmin) {
                try {
                    const finParams = new URLSearchParams();
                    if (finTimeframe !== 'all') {
                        finParams.append('timeframe', finTimeframe);
                        if (finTimeframe === 'history') {
                            finParams.append('date', finDate);
                        } else if (finTimeframe === 'custom') {
                            finParams.append('startDate', finStartDate);
                            finParams.append('endDate', finEndDate);
                        }
                    }
                    const finRes = await fetch(`${API_BASE_URL_PORTAL}/api/dashboard/financial-stats?${finParams.toString()}`, {
                        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                    });
                    const finData = await finRes.json();
                    setFinancialStats(Array.isArray(finData.data) ? finData.data : []);
                } catch {
                    setFinancialStats([]);
                }
            }
        } catch (err) {
            console.error("Dashboard refresh error:", err);
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
            setHasInitialLoaded(true);
        }
    }, [appliedGlobalFilter, fetchAllEnquiries, isSuperAdmin, hasMultipleDomains, user.domain, appliedStaffId, appliedTrendRange, appliedTrendHistoryDate, appliedTrendStartDate, appliedTrendEndDate, appliedSourceTypeFilter, appliedCompanyFilter]);

    const fetchFinLeads = useCallback(async (domain, payFilter, page) => {
        setFinLeadsLoading(true);
        try {
            const params = new URLSearchParams({ page, limit: FIN_LEADS_LIMIT });
            if (domain && domain !== 'All') params.append('domain', domain);
            if (payFilter && payFilter !== 'All') params.append('payment_status', payFilter);
            
            if (finTimeframe !== 'all') {
                params.append('timeframe', finTimeframe);
                if (finTimeframe === 'history') {
                    params.append('date', finDate);
                } else if (finTimeframe === 'custom') {
                    params.append('startDate', finStartDate);
                    params.append('endDate', finEndDate);
                }
            }

            const res = await fetch(`${API_BASE_URL_PORTAL}/api/dashboard/financial-leads?${params.toString()}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const json = await res.json();
            setFinLeadsData(Array.isArray(json.data) ? json.data : []);
            setFinLeadsTotal(json.total || 0);
        } catch {
            setFinLeadsData([]);
            setFinLeadsTotal(0);
        } finally {
            setFinLeadsLoading(false);
        }
    }, [finTimeframe, finDate, finStartDate, finEndDate]);

    const openFinLeadsModal = (domain, payFilter = 'All') => {
        setFinLeadsDomain(domain);
        setFinLeadsPayFilter(payFilter);
        setFinLeadsPage(1);
        setFinLeadsModal(true);
        fetchFinLeads(domain, payFilter, 1);
    };

    const exportFinLeadsToCSV = async () => {
        setIsExporting(true);
        try {
            const params = new URLSearchParams({ page: 1, limit: 100000 }); // Large limit to get all
            if (finLeadsDomain && finLeadsDomain !== 'All') params.append('domain', finLeadsDomain);
            if (finLeadsPayFilter && finLeadsPayFilter !== 'All') params.append('payment_status', finLeadsPayFilter);
            
            if (finTimeframe !== 'all') {
                params.append('timeframe', finTimeframe);
                if (finTimeframe === 'history') {
                    params.append('date', finDate);
                } else if (finTimeframe === 'custom') {
                    params.append('startDate', finStartDate);
                    params.append('endDate', finEndDate);
                }
            }

            const res = await fetch(`${API_BASE_URL_PORTAL}/api/dashboard/financial-leads?${params.toString()}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const json = await res.json();
            const exportData = Array.isArray(json.data) ? json.data : [];
            
            if (exportData.length === 0) {
                alert('No data to export.');
                return;
            }

            const headers = ['Lead Code', 'Student Name', 'Phone', 'Email', 'Domain', 'Category', 'Course', 'Assigned To', 'Status', 'Payment Status', 'Total Fees', 'Paid Amount', 'Pending Amount', 'Refund Status', 'Refund Amount'];
            
            const csvRows = [headers.join(',')];
            
            exportData.forEach(lead => {
                const row = [
                    lead.lead_code || '',
                    `"${(lead.student_name || '').replace(/"/g, '""')}"`,
                    lead.phone || '',
                    lead.email || '',
                    lead.domain || '',
                    lead.category || '',
                    `"${(lead.interested_in || '').replace(/"/g, '""')}"`,
                    `"${(lead.assigned_to_name || '').replace(/"/g, '""')}"`,
                    lead.status || '',
                    lead.payment_status || '',
                    lead.total_fees || 0,
                    lead.paid_amount || 0,
                    lead.pending_amount || 0,
                    lead.refund_status || '',
                    lead.refund_amount || 0
                ];
                csvRows.push(row.join(','));
            });

            const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.setAttribute('hidden', '');
            a.setAttribute('href', url);
            a.setAttribute('download', `financial_leads_${finLeadsDomain}_${finLeadsPayFilter}_${new Date().getTime()}.csv`);
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } catch (err) {
            console.error('Export failed:', err);
            alert('Failed to export data.');
        } finally {
            setIsExporting(false);
        }
    };

    const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

    const payStatusColor = (ps) => {
        const s = String(ps || '').toLowerCase().trim();
        if (s === 'full payment') return 'bg-emerald-100 text-emerald-700';
        if (s === 'partial payment') return 'bg-amber-100 text-amber-700';
        if (s === 'advance payment') return 'bg-blue-100 text-blue-700';
        if (s === 'fully refund') return 'bg-purple-100 text-purple-700';
        if (s === 'no fee') return 'bg-slate-100 text-slate-500';
        return 'bg-red-50 text-red-500'; // Pending payment / unknown
    };

    const fetchTrendData = useCallback(async () => {

        setIsTrendLoading(true);
        const domain = (isSuperAdmin || hasMultipleDomains) ? appliedGlobalFilter : user.domain;
        try {
            const tzOffset = new Date().getTimezoneOffset();
            let url = `${API_BASE_URL_PORTAL}/api/dashboard/enquiry-trends?range=${appliedTrendRange}&domain=${domain}&tzOffset=${tzOffset}`;
            if (appliedStaffId && appliedStaffId !== 'All') url += `&userId=${appliedStaffId}`;
            if (appliedSourceTypeFilter !== 'All') url += `&source_type=${appliedSourceTypeFilter}`;
            if (appliedCompanyFilter !== 'All') url += `&company_name=${appliedCompanyFilter}`;

            if (appliedTrendRange === 'custom') {
                url += `&startDate=${appliedTrendStartDate}&endDate=${appliedTrendEndDate}`;
            } else if (appliedTrendRange === 'day' && appliedTrendHistoryDate !== istToday) {
                // If it's the 'day' view but a different date is selected, treat as historical day
                url += `&date=${appliedTrendHistoryDate}`;
            }

            const res = await fetch(url, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (res.ok) {
                const data = await res.json();
                setTrendData(data);
            }
        } catch (err) {
            console.error("Trend fetch error:", err);
        } finally {
            setIsTrendLoading(false);
        }
    }, [appliedTrendRange, appliedTrendStartDate, appliedTrendEndDate, appliedTrendHistoryDate, appliedGlobalFilter, isSuperAdmin, user.domain, appliedStaffId, appliedSourceTypeFilter, appliedCompanyFilter]);

    useEffect(() => {
        fetchTrendData();
    }, [fetchTrendData]);

    const handleApplyFilters = () => {
        setAppliedTrendRange(trendRange);
        setAppliedTrendHistoryDate(trendHistoryDate);
        setAppliedTrendStartDate(trendStartDate);
        setAppliedTrendEndDate(trendEndDate);
        setAppliedStaffId(selectedStaffId);
        // Global filter is now controlled externally by the Layout header
        setAppliedSourceTypeFilter(sourceTypeFilter);
        setAppliedCompanyFilter(companyFilter);
    };

    const isFilterDirty =
        trendRange !== appliedTrendRange ||
        trendHistoryDate !== appliedTrendHistoryDate ||
        trendStartDate !== appliedTrendStartDate ||
        trendEndDate !== appliedTrendEndDate ||
        selectedStaffId !== appliedStaffId ||
        globalFilter !== appliedGlobalFilter ||
        sourceTypeFilter !== appliedSourceTypeFilter ||
        companyFilter !== appliedCompanyFilter;

    useEffect(() => {
        // Auto-fetch if NOT in custom range
        if (trendRange !== 'custom') {
            handleApplyFilters();
        }
    }, [trendRange, trendHistoryDate, selectedStaffId, sourceTypeFilter, companyFilter]);

    useEffect(() => {
        refreshDashboardData(false);
    }, [refreshDashboardData, appliedGlobalFilter, appliedStaffId, appliedTrendRange, appliedTrendHistoryDate, appliedTrendStartDate, appliedTrendEndDate, appliedSourceTypeFilter, appliedCompanyFilter]);

    useEffect(() => {
        const timer = setInterval(() => {
            refreshDashboardData(false);
        }, AUTO_REFRESH_MS);
        return () => clearInterval(timer);
    }, [refreshDashboardData]);

    // Refresh financial stats when timeframe changes
    useEffect(() => {
        if (isSuperAdmin) {
            const fetchFinancialStats = async () => {
                try {
                    const finParams = new URLSearchParams();
                    if (finTimeframe !== 'all') {
                        finParams.append('timeframe', finTimeframe);
                        if (finTimeframe === 'history') {
                            finParams.append('date', finDate);
                        } else if (finTimeframe === 'custom') {
                            finParams.append('startDate', finStartDate);
                            finParams.append('endDate', finEndDate);
                        }
                    }
                    const finRes = await fetch(`${API_BASE_URL_PORTAL}/api/dashboard/financial-stats?${finParams.toString()}`, {
                        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                    });
                    const finData = await finRes.json();
                    setFinancialStats(Array.isArray(finData.data) ? finData.data : []);
                } catch (error) {
                    console.error('Financial stats fetch error:', error);
                    setFinancialStats([]);
                }
            };
            fetchFinancialStats();
        }
    }, [finTimeframe, finDate, finStartDate, finEndDate, isSuperAdmin]);

    useEffect(() => {
        if (isSuperAdmin && appliedGlobalFilter !== 'All') {
            setFinLeadsDomain(appliedGlobalFilter);
            setFinLeadsPayFilter('All');
            setFinLeadsPage(1);
            fetchFinLeads(appliedGlobalFilter, 'All', 1);
        }
    }, [appliedGlobalFilter, isSuperAdmin, fetchFinLeads]);

    if (isLoading) {
        return <LoadingScreen message="Loading dashboard data..." fullPage={false} />;
    }

    const StatCard = ({ title, value, icon, color, onClick, small }) => (
        <div
            onClick={onClick}
            className={`${color} rounded-2xl p-4 shadow-sm border border-white/10 hover:scale-[1.02] transition-all cursor-pointer group relative overflow-hidden`}
        >
            <div className="flex justify-between items-start relative z-10">
                <div>
                    <p className="text-[9px] font-black text-white/60 uppercase tracking-widest mb-1">{title}</p>
                    <h3 className={`${small ? 'text-lg' : 'text-3xl'} font-black text-white tracking-tighter`}>{value}</h3>
                </div>
                <div className={`p-2 bg-white/20 rounded-lg text-white`}>
                    {icon}
                </div>
            </div>
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform">
                {icon}
            </div>
        </div>
    );

    const MiniStatCard = ({ title, value, label, color, bgColor, onClick }) => (
        <button onClick={onClick} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm text-left hover:shadow-md transition-all">
            <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">{title}</p>
                <div className="flex items-baseline gap-2">
                    <h4 className={`text-2xl font-black ${color}`}>{value}</h4>
                    <span className="text-[10px] text-slate-500 font-medium">{label}</span>
                </div>
            </div>
            <div className={`${bgColor} ${color} px-2 py-1 rounded-lg text-[10px] font-black uppercase`}>
                Live
            </div>
        </button>
    );

    const activeDomainStr = appliedGlobalFilter === 'All' ? (isSuperAdmin ? 'OVERALL' : (user.domain || 'All')) : appliedGlobalFilter;
    const isOverseasActive = typeof activeDomainStr === 'string' && activeDomainStr.toLowerCase().includes('overseas');
    const isFranchiseActive = typeof activeDomainStr === 'string' && (activeDomainStr.toLowerCase().includes('franchise') || activeDomainStr.toLowerCase().includes('college contact'));

    return (
        <>
        <div className="p-6 space-y-8 bg-slate-50 min-h-screen">
            <SEO 
                title="Dashboard" 
                description="View real-time analytics, enquiries, and lead performance on your Bluestone Group of Institutions Portal dashboard."
            />
            <header className="flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Dashboard Control</h1>
                        <p className="text-slate-500 font-medium text-xs uppercase tracking-widest">
                            {user.name} • {user.role} • {(() => {
                                let domainStr = appliedGlobalFilter === 'All' ? (isSuperAdmin ? 'OVERALL PERFORMANCE' : (user.domain || 'MY ACCESS')) : appliedGlobalFilter;
                                if (isAgent && user?.company_name && typeof domainStr === 'string' && domainStr !== 'OVERALL PERFORMANCE') {
                                    return user.company_name;
                                }
                                return domainStr;
                            })()}
                        </p>
                    </div>

                    <div className="flex flex-nowrap items-center gap-3">
                        
                        {(isAdminTier && domains.length > 0 && globalActiveDomain === 'All') && (
                            <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-xl shadow-sm">
                                <Filter size={14} className="text-slate-400" />
                                <select
                                    value={localFilter}
                                    onChange={(e) => {
                                        setLocalFilter(e.target.value);
                                        setAppliedLocalFilter(e.target.value);
                                    }}
                                    className="bg-transparent font-bold text-xs outline-none"
                                >
                                    {isSuperAdmin && <option value="All">All Domains</option>}
                                    {!isSuperAdmin && domains.length > 0 && <option value="All">Assigned Domains</option>}
                                    {domains.map((d) => <option key={d} value={d}>{d}</option>)}
                                </select>
                            </div>
                        )}

                        {isSuperAdmin && (
                            <>
                                <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-xl shadow-sm">
                                    <TrendingUp size={14} className="text-emerald-500" />
                                    <select
                                        value={sourceTypeFilter}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setSourceTypeFilter(val);
                                            setAppliedSourceTypeFilter(val);
                                            if (val !== 'Agent') {
                                                setCompanyFilter('All');
                                                setAppliedCompanyFilter('All');
                                            }
                                        }}
                                        className="bg-transparent font-bold text-xs outline-none uppercase tracking-wider"
                                    >
                                        <option value="All">All Sources</option>
                                        <option value="Own">Own</option>
                                        <option value="Agent">Agent</option>
                                        <option value="Franchise">Franchise</option>
                                    </select>
                                </div>

                                {sourceTypeFilter === 'Agent' && (
                                    <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-xl shadow-sm animate-in fade-in slide-in-from-left-2 duration-300">
                                        <Users size={14} className="text-orange-500" />
                                        <select
                                            value={companyFilter}
                                            onChange={(e) => {
                                                setCompanyFilter(e.target.value);
                                                setAppliedCompanyFilter(e.target.value);
                                            }}
                                            className="bg-transparent font-bold text-xs outline-none uppercase tracking-wider"
                                        >
                                            <option value="All">All Companies</option>
                                            {agentCompanies.map(c => (
                                                <option key={c} value={c}>{c}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </>
                        )}

                        {/* Show Staff Filter for Admins and Super Admins, or if Staff list is explicitly populated (e.g. for team views) */}
                        {!isStaffUser && (
                            <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-2 rounded-xl shadow-sm">
                                <Users size={14} className="text-blue-500" />
                                <select
                                    value={selectedStaffId}
                                    onChange={(e) => {
                                        setSelectedStaffId(e.target.value);
                                        setAppliedStaffId(e.target.value);
                                    }}
                                    className="bg-transparent font-black text-[10px] outline-none uppercase tracking-wider min-w-[120px] cursor-pointer"
                                >
                                    <option value="All">All Staff</option>
                                    {allStaff.map(s => (
                                        <option key={s.id} value={s.id}>{s.name} ({s.role})</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div
                            className="flex items-center gap-2 bg-blue-600 px-4 py-2 rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all cursor-pointer group"
                            onClick={() => refreshDashboardData(true)}
                        >
                            <RefreshCcw size={14} className={`text-white ${(isRefreshing || isTrendLoading) ? 'animate-spin' : 'group-hover:rotate-180 transition-all duration-500'}`} />
                            {isRefreshing && <span className="text-[10px] text-white font-black uppercase animate-pulse">Syncing...</span>}
                        </div>
                    </div>
                </div>

                {/* --- GLOBAL TIMEFRAME CONTROLS --- */}
                <div className="flex flex-wrap items-center gap-4 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-1 rounded-xl border border-slate-100">
                        {['day', 'week', 'month', 'year', 'custom'].map((r) => (
                            <button
                                key={r}
                                onClick={() => setTrendRange(r)}
                                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${trendRange === r
                                    ? 'bg-white text-blue-600 shadow-sm border border-slate-200'
                                    : 'text-slate-400 hover:text-slate-600'
                                    }`}
                            >
                                {r}
                            </button>
                        ))}
                    </div>

                    <div className="h-6 w-[1px] bg-slate-200 hidden sm:block"></div>

                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl">
                        <Calendar size={14} className="text-blue-500" />
                        <input
                            type="date"
                            value={trendHistoryDate}
                            max={new Date().toISOString().split('T')[0]}
                            onChange={(e) => {
                                setTrendHistoryDate(e.target.value);
                                setTrendRange('day');
                            }}
                            className="bg-transparent font-black text-[10px] outline-none uppercase tracking-wider cursor-pointer text-slate-600"
                        />
                    </div>

                    {trendRange === 'custom' && (
                        <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-4 duration-300">
                            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5">
                                <span className="text-[9px] font-black text-slate-400 uppercase">From</span>
                                <input
                                    type="date"
                                    value={trendStartDate}
                                    onChange={(e) => setTrendStartDate(e.target.value)}
                                    className="text-[10px] font-bold text-slate-600 outline-none border-none bg-transparent w-28"
                                />
                            </div>
                            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5">
                                <span className="text-[9px] font-black text-slate-400 uppercase">To</span>
                                <input
                                    type="date"
                                    value={trendEndDate}
                                    onChange={(e) => setTrendEndDate(e.target.value)}
                                    className="text-[10px] font-bold text-slate-600 outline-none border-none bg-transparent w-28"
                                />
                            </div>
                            <div className="ml-auto flex items-center gap-4">
                                {trendRange === 'custom' && isFilterDirty && (
                                    <button
                                        onClick={handleApplyFilters}
                                        className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-red-200 flex items-center gap-2"
                                    >
                                        <Filter size={12} /> Apply Search
                                    </button>
                                )}

                            </div>
                        </div>
                    )}
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                        Showing: <span className="text-blue-600">
                            {appliedTrendRange === 'day' ? `Selected Date (${appliedTrendHistoryDate})` :
                                appliedTrendRange === 'custom' ? `${appliedTrendStartDate} to ${appliedTrendEndDate}` :
                                    `Current ${appliedTrendRange}`}
                        </span>
                    </p>

                </div>
            </header>


            {/* Stat Cards Grid */}
            <div className="space-y-6">
                {/* Header for Stat Cards Section */}
                <div
                    className="flex items-center justify-between group cursor-pointer"
                    onClick={() => setIsStatsExpanded(!isStatsExpanded)}
                >
                    <div className="flex items-center gap-3">
                        <BarChart3 size={16} className="text-slate-400 group-hover:text-blue-600 transition-colors" />
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-slate-600 transition-colors">
                            {isStatsExpanded ? "Overview Summary" : "Expand Summary stats"}
                        </h4>
                    </div>
                    <div className="bg-white border border-slate-200 p-1 rounded-lg text-slate-400 group-hover:text-blue-600 group-hover:border-blue-200 transition-all shadow-sm">
                        {isStatsExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </div>
                </div>

                {isStatsExpanded && (
                    <div className={`space-y-6 animate-in fade-in zoom-in-95 duration-300 ${isRefreshing ? 'opacity-60 pointer-events-none' : ''}`}>
                        {/* Tier 1: Life-time Totals (Large) */}
                        {isOverseasActive ? (
                            <>
                                <div className="flex items-center gap-3 border-b border-slate-200 pb-2 mb-4">
                                    <GraduationCap size={18} className="text-emerald-600" />
                                    <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest">Overseas Pipeline Metrics</h4>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                                    <StatCard title="Total Application" value={stats.totalEnrolled} icon={<GraduationCap size={24} />} color="bg-gradient-to-br from-emerald-700 to-emerald-500" onClick={() => handleCardClick('totalEnrolled')} />
                                    <StatCard title="Total Processed" value={stats.totalProcessed} icon={<TrendingUp size={24} />} color="bg-gradient-to-br from-blue-700 to-blue-500" onClick={() => handleCardClick('totalProcessed')} />
                                    <StatCard title="With CAS Team" value={stats.withCasTeam} icon={<AlertCircle size={24} />} color="bg-gradient-to-br from-purple-700 to-purple-500" onClick={() => handleCardClick('withCasTeam')} />
                                    <StatCard title="Completed" value={stats.totalCompleted} icon={<CheckCircle2 size={24} />} color="bg-gradient-to-br from-amber-700 to-amber-500" onClick={() => handleCardClick('totalCompleted')} />
                                </div>
                                
                                <div className="flex items-center gap-3 border-b border-slate-200 pb-2 mb-4 mt-6">
                                    <Users size={18} className="text-rose-600" />
                                    <h4 className="text-sm font-black text-slate-700 uppercase tracking-widest">Lead Generation & Enquiry Flow</h4>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                                    <StatCard title="Total Enquiry" value={stats.totalEnquiry} icon={<Users size={24} />} color="bg-gradient-to-br from-rose-700 to-rose-500" onClick={() => handleCardClick('totalEnquiry')} />
                                    <StatCard title="Total Confirmed Leads" value={stats.totalFollowup} icon={<PhoneCall size={24} />} color="bg-gradient-to-br from-orange-600 to-amber-500" onClick={() => handleCardClick('totalFollowup')} />
                                    <StatCard title="Total Pendings" value={stats.totalPending} icon={<AlertCircle size={24} />} color="bg-gradient-to-br from-slate-800 to-slate-600" onClick={() => handleCardClick('totalPending')} />
                                    <StatCard title="Total Dropped" value={stats.totalDropped} icon={<UserX size={24} />} color="bg-gradient-to-br from-indigo-700 to-indigo-500" onClick={() => handleCardClick('totalDropped')} />
                                    <StatCard title="Total Not Interested" value={stats.totalInvalid} icon={<XCircle size={24} />} color="bg-gradient-to-br from-red-700 to-red-500" onClick={() => handleCardClick('totalInvalid')} />
                                </div>
                            </>
                        ) : isFranchiseActive ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-6">
                                <StatCard title="Total Leads (New)" value={stats.totalNew} icon={<Users size={24} />} color="bg-gradient-to-br from-blue-700 to-blue-500" onClick={() => handleCardClick('totalNew')} />
                                <StatCard title="Contacted" value={stats.totalContacted} icon={<PhoneCall size={24} />} color="bg-gradient-to-br from-indigo-600 to-indigo-500" onClick={() => handleCardClick('totalContacted')} />
                                <StatCard title="Waiting Confirmation" value={stats.totalPending} icon={<AlertCircle size={24} />} color="bg-gradient-to-br from-amber-600 to-amber-500" onClick={() => handleCardClick('totalPending')} />
                                <StatCard title="Confirmed" value={stats.totalConfirmed} icon={<CheckCircle2 size={24} />} color="bg-gradient-to-br from-emerald-600 to-emerald-500" onClick={() => handleCardClick('totalConfirmed')} />
                                <StatCard title="Interested" value={stats.totalInterested} icon={<TrendingUp size={24} />} color="bg-gradient-to-br from-teal-600 to-teal-500" onClick={() => handleCardClick('totalInterested')} />
                                <StatCard title="Not Interested" value={stats.totalNotInterested} icon={<XCircle size={24} />} color="bg-gradient-to-br from-rose-600 to-rose-500" onClick={() => handleCardClick('totalNotInterested')} />
                                <StatCard title="Dropped" value={stats.totalDropped} icon={<UserX size={24} />} color="bg-gradient-to-br from-slate-600 to-slate-500" onClick={() => handleCardClick('totalDropped')} />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6">
                                <StatCard title="Total Enquiry" value={stats.totalEnquiry} icon={<Users size={24} />} color="bg-gradient-to-br from-rose-700 to-rose-500" onClick={() => handleCardClick('totalEnquiry')} />
                                <StatCard title="Total Confirmed Leads" value={stats.totalFollowup} icon={<PhoneCall size={24} />} color="bg-gradient-to-br from-orange-600 to-amber-500" onClick={() => handleCardClick('totalFollowup')} />
                                <StatCard title="Total Enrolled" value={stats.totalEnrolled} icon={<GraduationCap size={24} />} color="bg-gradient-to-br from-emerald-700 to-emerald-500" onClick={() => handleCardClick('totalEnrolled')} />
                                <StatCard title="Total Pendings" value={stats.totalPending} icon={<AlertCircle size={24} />} color="bg-gradient-to-br from-slate-800 to-slate-600" onClick={() => handleCardClick('totalPending')} />
                                <StatCard title="Total Dropped" value={stats.totalDropped} icon={<UserX size={24} />} color="bg-gradient-to-br from-indigo-700 to-indigo-500" onClick={() => handleCardClick('totalDropped')} />
                                <StatCard title="Total Not Interested" value={stats.totalInvalid} icon={<XCircle size={24} />} color="bg-gradient-to-br from-red-700 to-red-500" onClick={() => handleCardClick('totalInvalid')} />
                            </div>
                        )}

                        {/* Tier 2: Period Snapshot (Large) */}
                        <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
                            <TrendingUp size={16} className="text-blue-500" />
                            <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Period Performance ({trendRange})</h4>
                        </div>
                        {isOverseasActive ? (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                                    <MiniStatCard title="Application" value={stats.todayEnrolled} color="text-emerald-600" bgColor="bg-emerald-100" onClick={() => handleCardClick('totalEnrolled', true)} />
                                    <MiniStatCard title="Processed" value={stats.todayProcessed} color="text-blue-600" bgColor="bg-blue-100" onClick={() => {}} />
                                    <MiniStatCard title="With CAS Team" value={stats.todayCasTeam} color="text-purple-600" bgColor="bg-purple-100" onClick={() => {}} />
                                    <MiniStatCard title="Completed" value={stats.todayCompleted} color="text-amber-600" bgColor="bg-amber-100" onClick={() => handleCardClick('totalCompleted', true)} />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                                    <MiniStatCard title="Enquiries" value={stats.todayEnquiry} color="text-red-600" bgColor="bg-red-100" onClick={() => handleCardClick('totalEnquiry', true)} />
                                    <MiniStatCard title="Confirmed Leads" value={stats.todayFollowup} color="text-orange-600" bgColor="bg-orange-100" onClick={() => handleCardClick('totalFollowup', true)} />
                                    <MiniStatCard title="Pendings" value={stats.todayPending} color="text-slate-700" bgColor="bg-slate-200" onClick={() => handleCardClick('totalPending', true)} />
                                    <MiniStatCard title="Dropped" value={stats.todayDropped} color="text-indigo-600" bgColor="bg-indigo-100" onClick={() => handleCardClick('totalDropped', true)} />
                                    <MiniStatCard title="Not Interested" value={stats.todayInvalid} color="text-rose-700" bgColor="bg-rose-100" onClick={() => handleCardClick('totalInvalid', true)} />
                                </div>
                            </>
                        ) : isFranchiseActive ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-6">
                                <MiniStatCard title="New" value={stats.todayNew} color="text-blue-600" bgColor="bg-blue-100" onClick={() => handleCardClick('totalNew', true)} />
                                <MiniStatCard title="Contacted" value={stats.todayContacted} color="text-indigo-600" bgColor="bg-indigo-100" onClick={() => handleCardClick('totalContacted', true)} />
                                <MiniStatCard title="Waiting Conf." value={stats.todayPending} color="text-amber-600" bgColor="bg-amber-100" onClick={() => handleCardClick('totalPending', true)} />
                                <MiniStatCard title="Confirmed" value={stats.todayConfirmed} color="text-emerald-600" bgColor="bg-emerald-100" onClick={() => handleCardClick('totalConfirmed', true)} />
                                <MiniStatCard title="Interested" value={stats.todayInterested} color="text-teal-600" bgColor="bg-teal-100" onClick={() => handleCardClick('totalInterested', true)} />
                                <MiniStatCard title="Not Interested" value={stats.todayNotInterested} color="text-rose-600" bgColor="bg-rose-100" onClick={() => handleCardClick('totalNotInterested', true)} />
                                <MiniStatCard title="Dropped" value={stats.todayDropped} color="text-slate-600" bgColor="bg-slate-200" onClick={() => handleCardClick('totalDropped', true)} />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6">
                                <MiniStatCard
                                    title="Enquiries"
                                    value={stats.todayEnquiry}
                                    color="text-red-600"
                                    bgColor="bg-red-100"
                                    onClick={() => handleCardClick('totalEnquiry', true)}
                                />
                                <MiniStatCard
                                    title="Confirmed Leads"
                                    value={stats.todayFollowup}
                                    color="text-orange-600"
                                    bgColor="bg-orange-100"
                                    onClick={() => handleCardClick('totalFollowup', true)}
                                />
                                <MiniStatCard
                                    title="Enrolled"
                                    value={stats.todayEnrolled}
                                    color="text-emerald-600"
                                    bgColor="bg-emerald-100"
                                    onClick={() => handleCardClick('totalEnrolled', true)}
                                />
                                <MiniStatCard
                                    title="Pendings"
                                    value={stats.todayPending}
                                    color="text-slate-700"
                                    bgColor="bg-slate-200"
                                    onClick={() => handleCardClick('totalPending', true)}
                                />
                                <MiniStatCard
                                    title="Dropped"
                                    value={stats.todayDropped}
                                    color="text-indigo-600"
                                    bgColor="bg-indigo-100"
                                    onClick={() => handleCardClick('totalDropped', true)}
                                />
                                <MiniStatCard
                                    title="Not Interested"
                                    value={stats.todayInvalid}
                                    color="text-rose-700"
                                    bgColor="bg-rose-100"
                                    onClick={() => handleCardClick('totalInvalid', true)}
                                />
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* ===== FINANCIAL ANALYTICS — SUPER ADMIN ONLY ===== */}
            {(() => {
                const activeFinancialStats = appliedGlobalFilter === 'All' 
                    ? financialStats 
                    : financialStats.filter(d => d.domain === appliedGlobalFilter);
                
                if (!isSuperAdmin || activeFinancialStats.length === 0) return null;
                
                // Hide financial analytics for Lead Center, Franchise, and College Contacts
                const hiddenDomains = ['lead center', 'franchise', 'college contacts'];
                const activeDomainLower = (appliedGlobalFilter || '').toLowerCase();
                if (hiddenDomains.some(d => activeDomainLower.includes(d))) return null;
                
                const totalBilled = activeFinancialStats.reduce((s, d) => s + Number(d.total_fees || 0), 0);
                const totalCollected = activeFinancialStats.reduce((s, d) => s + Number(d.paid_amount || 0), 0);
                const totalPending = activeFinancialStats.reduce((s, d) => s + Number(d.pending_amount || 0), 0);
                
                const pieData = [
                    { name: 'Collected', value: totalCollected, color: '#10b981' },
                    { name: 'Pending', value: totalPending, color: '#f59e0b' }
                ].filter(d => d.value > 0);

                return (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
                        {/* Header */}
                        <div
                            className="flex items-center justify-between px-6 py-4 border-b border-slate-100 cursor-pointer group"
                            onClick={() => setIsFinExpanded(!isFinExpanded)}
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-500 flex items-center justify-center shadow-sm">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                                </div>
                                <div>
                                    <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Financial Analytics {appliedGlobalFilter !== 'All' && <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full ml-2 border border-emerald-100">{appliedGlobalFilter}</span>}</h3>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{appliedGlobalFilter === 'All' ? 'Domain-wise fee collection overview' : 'Domain specific financial breakdown'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="hidden sm:flex items-center gap-4 text-[10px] font-black uppercase tracking-widest">
                                    <span className="text-emerald-600">₹{totalCollected.toLocaleString('en-IN')} Collected</span>
                                    <span className="text-amber-500">₹{totalPending.toLocaleString('en-IN')} Pending</span>
                                </div>
                                <div 
                                    className="flex items-center gap-2 bg-white border border-slate-200 px-2 py-1 rounded-lg shadow-sm"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <Filter size={10} className="text-slate-400" />
                                    <select
                                        value={finTimeframe}
                                        onChange={(e) => setFinTimeframe(e.target.value)}
                                        className="bg-transparent font-black text-[9px] outline-none uppercase tracking-wider"
                                    >
                                        <option value="all">All Time</option>
                                        <option value="today">Today</option>
                                        <option value="week">Last 7 Days</option>
                                        <option value="month">Last 30 Days</option>
                                        <option value="year">Last Year</option>
                                        <option value="custom">Custom Range</option>
                                    </select>
                                </div>
                                
                                {finTimeframe === 'custom' && (
                                    <div className="flex items-center gap-2 bg-white border border-slate-200 px-2 py-1 rounded-lg shadow-sm" onClick={e => e.stopPropagation()}>
                                        <input 
                                            type="date" 
                                            value={finStartDate} 
                                            onChange={(e) => setFinStartDate(e.target.value)} 
                                            className="bg-transparent font-black text-[9px] outline-none text-slate-600 cursor-pointer" 
                                        />
                                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">To</span>
                                        <input 
                                            type="date" 
                                            value={finEndDate} 
                                            onChange={(e) => setFinEndDate(e.target.value)} 
                                            className="bg-transparent font-black text-[9px] outline-none text-slate-600 cursor-pointer" 
                                        />
                                    </div>
                                )}
                                <div className="text-slate-400 group-hover:text-blue-600 transition-colors">
                                    {isFinExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                </div>
                            </div>
                        </div>

                        {/* Body */}
                        {isFinExpanded && (
                            <div className="p-6 animate-in fade-in zoom-in-95 duration-300 bg-slate-50/50">
                                {/* Summary Row */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 mb-6">
                                    {[
                                        { label: 'Total Billed', value: totalBilled, color: 'text-slate-700', bg: 'bg-white', border: 'border-slate-200', action: 'enrolled_leads' },
                                        { label: 'Total Collected', value: totalCollected, color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', action: 'collected' },
                                        { label: 'Total Refunded', value: activeFinancialStats.reduce((s, d) => s + Number(d.total_refunded_amount || 0), 0), color: 'text-purple-700', bg: 'bg-purple-50', border: 'border-purple-200', action: 'refunded' },
                                        { label: 'Net Revenue', value: activeFinancialStats.reduce((s, d) => s + Number(d.net_revenue || 0), 0), color: 'text-teal-700', bg: 'bg-teal-50', border: 'border-teal-200', action: 'collected' },
                                        { label: 'Pending Dues', value: totalPending, color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', action: 'pending_dues' },
                                        { label: 'Enrolled Leads', value: activeFinancialStats.reduce((s, d) => s + Number(d.total_leads || 0), 0), color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200', isCount: true, action: 'enrolled_leads' },
                                        { label: 'Dropped (Paid)', value: activeFinancialStats.reduce((s, d) => s + Number(d.dropped_count || 0), 0), color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', isCount: true, action: 'dropped_paid' },
                                    ].map(({ label, value, color, bg, border, isCount, action }) => (
                                        <div 
                                            key={label} 
                                            className={`${bg} border ${border} rounded-xl p-4 text-center shadow-sm hover:shadow-md transition-shadow ${action ? 'cursor-pointer hover:scale-[1.02]' : ''}`}
                                            onClick={() => action ? openFinLeadsModal('All', action) : null}
                                        >
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
                                            <p className={`text-xl font-black ${color}`}>{isCount ? value.toLocaleString('en-IN') : `₹${value.toLocaleString('en-IN')}`}</p>
                                        </div>
                                    ))}
                                </div>

                                {appliedGlobalFilter === 'All' ? (
                                    /* Per-Domain Breakdown */
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {financialStats
                                            .sort((a, b) => Number(b.total_fees || 0) - Number(a.total_fees || 0))
                                            .map((dom) => {
                                                const totalFees = Number(dom.total_fees || 0);
                                                const paidAmount = Number(dom.paid_amount || 0);
                                                const pendingAmount = Number(dom.pending_amount || 0);
                                                const collectionPct = totalFees > 0 ? Math.min(100, Math.round((paidAmount / totalFees) * 100)) : 0;
                                                const paidCount = Number(dom.paid_count || 0);
                                                const partialCount = Number(dom.partial_count || 0);
                                                const pendingCount = Number(dom.pending_count || 0);
                                                const droppedCount = Number(dom.dropped_count || 0);
                                                const totalRefunded = Number(dom.total_refunded_amount || 0);

                                                const domainColors = {
                                                    'IAS Academy': 'from-blue-600 to-blue-400',
                                                    'Overseas': 'from-emerald-600 to-teal-400',
                                                    'Placements': 'from-purple-600 to-violet-400',
                                                    'Techpark': 'from-cyan-600 to-sky-400',
                                                    'Language Hub': 'from-orange-600 to-amber-400',
                                                    'Elite Sports': 'from-rose-600 to-pink-400',
                                                    'Preschool': 'from-yellow-600 to-yellow-400',
                                                    'Startup': 'from-indigo-600 to-indigo-400',
                                                };
                                                const barColor = domainColors[dom.domain] || 'from-slate-600 to-slate-400';

                                                return (
                                                    <div
                                                        key={dom.domain}
                                                        className="bg-white rounded-xl p-4 border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/10 transition-all cursor-pointer group shadow-sm"
                                                        onClick={() => openFinLeadsModal(dom.domain)}
                                                        title={`View leads for ${dom.domain}`}
                                                    >
                                                        <div className="flex items-center justify-between mb-2">
                                                            <div className="flex items-center gap-2">
                                                                <div className={`w-2.5 h-2.5 rounded-full bg-gradient-to-br ${barColor} flex-shrink-0`} />
                                                                <span className="text-xs font-black text-slate-700">Bluestone {dom.domain}</span>
                                                                <span className="text-[9px] font-bold text-slate-400 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded-full">{dom.total_leads} leads</span>
                                                            </div>
                                                            <div className="flex items-center gap-3 text-[10px] font-black">
                                                                <span className="text-emerald-600">₹{paidAmount.toLocaleString('en-IN')}</span>
                                                                <span className="text-slate-300">/</span>
                                                                <span className="text-slate-500">₹{totalFees.toLocaleString('en-IN')}</span>
                                                                <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-black ${collectionPct >= 80 ? 'bg-emerald-100 text-emerald-700' : collectionPct >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                                                                    {collectionPct}%
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Progress Bar */}
                                                        <div className="w-full bg-slate-100 rounded-full h-2 mb-2">
                                                            <div
                                                                className={`h-2 rounded-full bg-gradient-to-r ${barColor} transition-all duration-500`}
                                                                style={{ width: `${collectionPct}%` }}
                                                            />
                                                        </div>

                                                        {/* Payment Status Pill Row */}
                                                        <div className="flex items-center gap-2 flex-wrap" onClick={e => e.stopPropagation()}>
                                                            <button onClick={() => openFinLeadsModal(dom.domain, 'Full payment')} className="text-[9px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full hover:bg-emerald-200 transition-colors">{paidCount} Full</button>
                                                            <button onClick={() => openFinLeadsModal(dom.domain, 'Partial Payment')} className="text-[9px] font-black text-amber-600 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-full hover:bg-amber-200 transition-colors">{partialCount} Partial</button>
                                                            <button onClick={() => openFinLeadsModal(dom.domain, 'Pending payment')} className="text-[9px] font-black text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full hover:bg-slate-200 transition-colors">{pendingCount} Pending</button>
                                                            {droppedCount > 0 && <button onClick={() => openFinLeadsModal(dom.domain, 'dropped_paid')} className="text-[9px] font-black text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-full hover:bg-rose-200 transition-colors">{droppedCount} Dropped</button>}
                                                            {totalRefunded > 0 && <button onClick={() => openFinLeadsModal(dom.domain, 'refunded')} className="text-[9px] font-black text-purple-600 bg-purple-50 border border-purple-100 px-2 py-0.5 rounded-full hover:bg-purple-200 transition-colors">₹{totalRefunded.toLocaleString('en-IN')} Refunded</button>}
                                                            {pendingAmount > 0 && (
                                                                <span className="ml-auto text-[9px] font-black text-red-500">₹{pendingAmount.toLocaleString('en-IN')} outstanding</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                    </div>
                                ) : (
                                    /* Single Domain Breakdown (Chart + Table) */
                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm col-span-1 flex flex-col items-center justify-center">
                                            <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-4 w-full text-center">Collection Ratio</h4>
                                            {totalBilled > 0 ? (
                                                <div className="h-48 w-full">
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <PieChart>
                                                            <Pie
                                                                data={pieData}
                                                                cx="50%"
                                                                cy="50%"
                                                                innerRadius={50}
                                                                outerRadius={70}
                                                                paddingAngle={5}
                                                                dataKey="value"
                                                            >
                                                                {pieData.map((entry, index) => (
                                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                                ))}
                                                            </Pie>
                                                            <Tooltip 
                                                                formatter={(value) => `₹${value.toLocaleString('en-IN')}`}
                                                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                                            />
                                                            <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                                                        </PieChart>
                                                    </ResponsiveContainer>
                                                </div>
                                            ) : (
                                                <div className="h-48 w-full flex items-center justify-center text-slate-400 text-xs font-bold italic">No financial data available</div>
                                            )}
                                        </div>
                                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm col-span-1 lg:col-span-2 overflow-hidden flex flex-col">
                                            <div className="flex items-center justify-between p-3 border-b border-slate-100 bg-slate-50">
                                                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                                    <Users size={12} className="text-emerald-500"/>
                                                    Financial Leads ({finLeadsTotal})
                                                </h4>
                                                <div className="flex gap-2">
                                                    <select
                                                        value={finLeadsPayFilter}
                                                        onChange={e => {
                                                            const p = e.target.value;
                                                            setFinLeadsPayFilter(p);
                                                            setFinLeadsPage(1);
                                                            fetchFinLeads(appliedGlobalFilter, p, 1);
                                                        }}
                                                        className="text-[9px] font-black uppercase tracking-widest border border-slate-200 rounded-lg px-2 py-1 outline-none bg-white"
                                                    >
                                                        <option value="All">All Status</option>
                                                        <option value="Full payment">Full Payment</option>
                                                        <option value="Partial Payment">Partial Payment</option>
                                                        <option value="Pending payment">Pending Payment</option>
                                                        <option value="Advance payment">Advance</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div className="flex-1 overflow-auto max-h-[300px]">
                                                {finLeadsLoading ? (
                                                    <div className="flex justify-center py-10 text-slate-400"><RefreshCcw size={16} className="animate-spin"/></div>
                                                ) : finLeadsData.length === 0 ? (
                                                    <div className="flex justify-center py-10 text-slate-400 text-xs font-bold">No leads found.</div>
                                                ) : (
                                                    <table className="w-full text-left border-collapse text-[10px]">
                                                        <thead className="bg-white sticky top-0 shadow-sm">
                                                            <tr>
                                                                <th className="p-2 font-black text-slate-400 uppercase tracking-widest border-b">Candidate</th>
                                                                <th className="p-2 font-black text-slate-400 uppercase tracking-widest border-b">Category</th>
                                                                <th className="p-2 font-black text-slate-400 uppercase tracking-widest border-b">Total Fees</th>
                                                                <th className="p-2 font-black text-slate-400 uppercase tracking-widest border-b">Paid</th>
                                                                <th className="p-2 font-black text-slate-400 uppercase tracking-widest border-b">Pending</th>
                                                                <th className="p-2 font-black text-slate-400 uppercase tracking-widest border-b">Status</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {finLeadsData.map((lead) => (
                                                                <tr key={lead.id} className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer" onClick={() => onLeadClick && onLeadClick(lead)}>
                                                                    <td className="p-2 font-bold text-slate-700">{lead.student_name} <br/><span className="text-[8px] text-slate-400 font-medium">{lead.lead_code}</span></td>
                                                                    <td className="p-2 text-slate-600">{lead.category}</td>
                                                                    <td className="p-2 font-black text-slate-600">₹{Number(lead.total_fees || 0).toLocaleString('en-IN')}</td>
                                                                    <td className="p-2 font-black text-emerald-600">₹{Number(lead.paid_amount || 0).toLocaleString('en-IN')}</td>
                                                                    <td className="p-2 font-black text-red-500">₹{Number(lead.pending_amount || 0).toLocaleString('en-IN')}</td>
                                                                    <td className="p-2">
                                                                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${lead.payment_status === 'Full payment' ? 'bg-emerald-100 text-emerald-700' : lead.payment_status === 'Partial Payment' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                                                                            {lead.payment_status || 'Pending'}
                                                                        </span>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                )}
                                            </div>
                                            <div className="p-2 border-t border-slate-100 bg-white flex justify-between items-center">
                                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Page {finLeadsPage} of {Math.ceil(finLeadsTotal/FIN_LEADS_LIMIT) || 1}</span>
                                                <div className="flex gap-1">
                                                    <button disabled={finLeadsPage <= 1} onClick={() => { setFinLeadsPage(finLeadsPage - 1); fetchFinLeads(appliedGlobalFilter, finLeadsPayFilter, finLeadsPage - 1); }} className="px-2 py-1 text-[9px] font-black bg-slate-100 text-slate-600 rounded disabled:opacity-50">PREV</button>
                                                    <button disabled={finLeadsPage >= Math.ceil(finLeadsTotal/FIN_LEADS_LIMIT)} onClick={() => { setFinLeadsPage(finLeadsPage + 1); fetchFinLeads(appliedGlobalFilter, finLeadsPayFilter, finLeadsPage + 1); }} className="px-2 py-1 text-[9px] font-black bg-slate-100 text-slate-600 rounded disabled:opacity-50">NEXT</button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                );
            })()}
{/* Trends Graph Section */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center justify-between w-full">
                        <div
                            className="flex items-center gap-2 group cursor-pointer"
                            onClick={() => setIsGraphExpanded(!isGraphExpanded)}
                        >
                            <BarChart3 size={18} className="text-blue-600 group-hover:scale-110 transition-transform" />
                            <h3 className="text-lg font-black text-slate-800 tracking-tight uppercase group-hover:text-blue-600 transition-colors">Performance Chart</h3>
                            <div className="ml-2 text-red-600 group-hover:text-blue-400 transition-colors">
                                {isGraphExpanded ? <ChevronUp size={25} /> : <ChevronDown size={25} />}
                            </div>
                        </div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 hidden sm:block">Visualization of {trendRange} trends</p>
                    </div>

                    <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm">
                        <Filter size={12} className="text-slate-400" />
                        <select
                            value={trendStatus}
                            onChange={(e) => setTrendStatus(e.target.value)}
                            className="bg-transparent font-black text-[10px] outline-none uppercase tracking-wider"
                        >
                            <option value="All">All Stats</option>
                            <option value="total">Total Enquiries</option>
                            <option value="followup">Confirmed Leads</option>
                            <option value="enrolled">Enrolled</option>
                            <option value="dropped">Dropped</option>
                        </select>
                    </div>
                </div>

                {isGraphExpanded && (
                    <div className={`h-[350px] w-full pt-4 animate-in fade-in slide-in-from-top-4 duration-500 ${isRefreshing ? 'opacity-60 pointer-events-none' : ''}`}>
                        {isTrendLoading ? (
                            <div className="h-full flex items-center justify-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                                <div className="flex flex-col items-center gap-2">
                                    <RefreshCcw size={20} className="text-blue-200 animate-spin" />
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Updating graph...</span>
                                </div>
                            </div>
                        ) : trendData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={350} minWidth={0} debounce={1}>
                                <AreaChart data={trendRange === 'day' ? trendData.filter(d => parseInt(d.label) >= 9 && parseInt(d.label) <= 18) : trendData}>
                                    <defs>
                                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorFollow" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorEnrolled" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorDropped" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis
                                        dataKey="label"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 9, fontWeight: 700, fill: '#64748b' }}
                                        dy={10}
                                        tickFormatter={(val) => {
                                            if (trendRange === 'day') {
                                                const h = parseInt(val);
                                                const start = h % 12 || 12;
                                                const nh = (h + 1) % 24;
                                                const end = nh % 12 || 12;
                                                return `${start}-${end}`;
                                            }
                                            if (trendRange === 'year') {
                                                const [y, m] = val.split('-');
                                                return new Date(y, m - 1).toLocaleString('default', { month: 'short' });
                                            }
                                            return val;
                                        }}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 9, fontWeight: 700, fill: '#64748b' }}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: '#fff',
                                            borderRadius: '12px',
                                            border: '1px solid #e2e8f0',
                                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                            padding: '12px'
                                        }}
                                        labelStyle={{ fontSize: '10px', fontWeight: 900, marginBottom: '8px', color: '#1e293b', textTransform: 'uppercase' }}
                                        itemStyle={{ fontSize: '11px', fontWeight: 700, padding: '2px 0' }}
                                        labelFormatter={(val) => {
                                            if (trendRange === 'day') {
                                                const h = parseInt(val);
                                                const start = h % 12 || 12;
                                                const nh = (h + 1) % 24;
                                                const end = nh % 12 || 12;
                                                const ampm = h >= 12 ? 'PM' : 'AM';
                                                return `${start}-${end} ${ampm}`;
                                            }
                                            return val;
                                        }}
                                    />
                                    {(trendStatus === 'All' || trendStatus === 'total') && (
                                        <Area
                                            name="Total Enquiries"
                                            type="monotone"
                                            dataKey="total"
                                            stroke="#3b82f6"
                                            strokeWidth={3}
                                            fillOpacity={1}
                                            fill="url(#colorTotal)"
                                            animationDuration={1500}
                                        />
                                    )}
                                    {(trendStatus === 'All' || trendStatus === 'followup') && (
                                        <Area
                                            name="Confirmed Leads"
                                            type="monotone"
                                            dataKey="followup"
                                            stroke="#f59e0b"
                                            strokeWidth={2}
                                            fillOpacity={1}
                                            fill="url(#colorFollow)"
                                            strokeDasharray="5 5"
                                            animationDuration={1500}
                                        />
                                    )}
                                    {(trendStatus === 'All' || trendStatus === 'enrolled') && (
                                        <Area
                                            name="Enrolled"
                                            type="monotone"
                                            dataKey="enrolled"
                                            stroke="#10b981"
                                            strokeWidth={2}
                                            fillOpacity={1}
                                            fill="url(#colorEnrolled)"
                                            animationDuration={1500}
                                        />
                                    )}
                                    {(trendStatus === 'All' || trendStatus === 'dropped') && (
                                        <Area
                                            name="Dropped"
                                            type="monotone"
                                            dataKey="dropped"
                                            stroke="#6366f1"
                                            strokeWidth={2}
                                            fillOpacity={1}
                                            fill="url(#colorDropped)"
                                            animationDuration={1500}
                                        />
                                    )}
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center px-6">
                                    Not enough data to generate trends for the selected domain/range
                                </span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Main Content Lists Section Header */}
            <div className="space-y-6">
                <div
                    className="flex items-center justify-between group cursor-pointer"
                    onClick={() => setIsTablesExpanded(!isTablesExpanded)}
                >
                    <div className="flex items-center gap-3">
                        <Users size={16} className="text-slate-400 group-hover:text-red-600 transition-colors" />
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-slate-600 transition-colors">
                            {isTablesExpanded ? "Enquiry Tables" : "Expand Enquiry Tables"}
                        </h4>
                    </div>
                    <div className="bg-white border border-slate-200 p-1 rounded-lg text-slate-400 group-hover:text-red-600 group-hover:border-red-200 transition-all shadow-sm">
                        {isTablesExpanded ? <ChevronUp size={25} /> : <ChevronDown size={25} />}
                    </div>
                </div>

                {isTablesExpanded && (
                    <div className={`grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 ${isRefreshing ? 'opacity-60 pointer-events-none' : ''}`}>
                        <LeadList
                            title={trendHistoryDate === istToday ? "Today's Enquiry" : `Enquiry on ${trendHistoryDate}`}
                            data={todayLeads} icon={<Calendar className="text-red-600" />} color="bg-red-50" badgeColor="bg-red-600"
                            currentPage={todayPage} setCurrentPage={setTodayPage} pageSize={todayLimit} setPageSize={setTodayLimit} userTier={getTier(user)}
                            showRemarks={true}
                            onLeadClick={handleLeadClick}
                            onRefresh={() => refreshDashboardData(false)}
                        />
                        <LeadList
                            title={trendHistoryDate === istToday ? "Today's Enquiry Status" : `Status Update on ${trendHistoryDate}`}
                            data={statusLeads} icon={<AlertCircle className="text-red-600" />} color="bg-red-50" badgeColor="bg-red-600"
                            currentPage={statusPage} setCurrentPage={setStatusPage} pageSize={statusLimit} setPageSize={setStatusLimit} userTier={getTier(user)}
                            showRemarks={true}
                            onLeadClick={handleLeadClick}
                            onRefresh={() => refreshDashboardData(false)}
                        />
                    </div>
                )}
            </div>
        </div>

        {/* ===== FINANCIAL LEADS DETAIL MODAL ===== */}
        {finLeadsModal && (
            <div className="fixed inset-0 z-[9999] flex items-start justify-center bg-slate-900/70 backdrop-blur-sm p-4 pt-10 overflow-y-auto animate-in fade-in duration-200">
                <div className="bg-white w-full max-w-6xl rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[90vh]">
                    {/* Modal Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-t-2xl flex-shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-500 flex items-center justify-center shadow-sm">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                            </div>
                            <div>
                                <h2 className="text-base font-black text-slate-800">Financial Leads</h2>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                                    {finLeadsDomain === 'All' ? 'All Domains' : `Bluestone ${finLeadsDomain}`}
                                    {finLeadsPayFilter !== 'All' ? ` • ${finLeadsPayFilter} only` : ''}
                                    {' '}• {finLeadsTotal} records
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            {/* Domain Filter */}
                            <select
                                value={finLeadsDomain}
                                onChange={e => {
                                    const d = e.target.value;
                                    setFinLeadsDomain(d);
                                    setFinLeadsPage(1);
                                    fetchFinLeads(d, finLeadsPayFilter, 1);
                                }}
                                className="text-xs font-bold border border-slate-200 rounded-lg px-3 py-1.5 outline-none bg-white"
                            >
                                <option value="All">All Domains</option>
                                {financialStats.map(d => (
                                    <option key={d.domain} value={d.domain}>{d.domain}</option>
                                ))}
                            </select>
                            {/* Payment Filter */}
                            <select
                                value={finLeadsPayFilter}
                                onChange={e => {
                                    const p = e.target.value;
                                    setFinLeadsPayFilter(p);
                                    setFinLeadsPage(1);
                                    fetchFinLeads(finLeadsDomain, p, 1);
                                }}
                                className="text-xs font-bold border border-slate-200 rounded-lg px-3 py-1.5 outline-none bg-white"
                            >
                                <option value="All">All Payment Status</option>
                                <option value="enrolled_leads">All Enrolled</option>
                                <option value="Full payment">Full Payment</option>
                                <option value="Partial Payment">Partial Payment</option>
                                <option value="Pending payment">Pending Payment</option>
                                <option value="Advance payment">Advance Payment</option>
                                <option value="collected">Collected (Any)</option>
                                <option value="pending_dues">Pending Dues (Balance)</option>
                                <option value="No Fee">No Fee</option>
                                <option value="refunded">Refunded / Processing</option>
                                <option value="dropped_paid">Dropped (Paid)</option>
                            </select>
                            <button
                                onClick={exportFinLeadsToCSV}
                                disabled={isExporting}
                                className={`text-xs font-bold border border-slate-200 rounded-lg px-3 py-1.5 transition-all ${isExporting ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700'}`}
                            >
                                {isExporting ? 'Exporting...' : 'Export CSV'}
                            </button>
                            <button
                                onClick={() => setFinLeadsModal(false)}
                                className="w-8 h-8 flex items-center justify-center rounded-xl bg-white border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-all text-slate-400"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                            </button>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-auto flex-1">
                        {finLeadsLoading ? (
                            <div className="flex items-center justify-center py-24 text-slate-400">
                                <svg className="animate-spin w-8 h-8 mr-3 text-emerald-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                                <span className="text-sm font-bold">Loading leads...</span>
                            </div>
                        ) : finLeadsData.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-24 text-slate-400 gap-3">
                                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                                <p className="text-sm font-bold">No leads found for this filter</p>
                            </div>
                        ) : (
                            <table className="w-full border-collapse text-xs min-w-[900px]">
                                <thead className="sticky top-0 z-10">
                                    <tr className="bg-slate-50 border-b border-slate-200">
                                        <th className="py-3 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">#</th>
                                        <th className="py-3 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Lead Code</th>
                                        <th className="py-3 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Candidate</th>
                                        <th className="py-3 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Phone</th>
                                        <th className="py-3 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Category</th>
                                        <th className="py-3 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Interested In</th>
                                        <th className="py-3 px-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Status</th>
                                        <th className="py-3 px-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Fees</th>
                                        <th className="py-3 px-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Paid</th>
                                        <th className="py-3 px-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Pending</th>
                                        <th className="py-3 px-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Refund Status</th>
                                        <th className="py-3 px-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Refund Amt</th>
                                        <th className="py-3 px-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                                        <th className="py-3 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Assigned To</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {finLeadsData.map((lead, idx) => (
                                        <tr 
                                            key={lead.id} 
                                            className="hover:bg-slate-50 transition-colors group cursor-pointer"
                                            onClick={() => onLeadClick ? onLeadClick(lead) : handleLeadClick(lead)}
                                        >
                                            <td className="py-3 px-4 text-slate-400 font-bold text-[10px]">
                                                {(finLeadsPage - 1) * FIN_LEADS_LIMIT + idx + 1}
                                            </td>
                                            <td className="py-3 px-4 text-slate-500 font-bold text-[10px]">{lead.lead_code || `#${lead.id}`}</td>
                                            <td className="py-3 px-4">
                                                <p className="font-black text-slate-800 text-[11px] leading-tight">{lead.student_name}</p>
                                                <p className="text-[9px] text-red-500 font-bold mt-0.5">{lead.domain}</p>
                                            </td>
                                            <td className="py-3 px-4 font-bold text-slate-600 text-[11px]">{lead.phone}</td>
                                            <td className="py-3 px-4 text-slate-500 text-[10px]">{lead.category || '—'}</td>
                                            <td className="py-3 px-4 text-slate-600 font-medium text-[10px]">{lead.interested_in || '—'}</td>
                                            <td className="py-3 px-4 text-center">
                                                <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${payStatusColor(lead.payment_status)}`}>
                                                    {lead.payment_status || 'Pending'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-right font-black text-slate-700 text-[11px]">{formatCurrency(lead.total_fees)}</td>
                                            <td className="py-3 px-4 text-right font-black text-emerald-600 text-[11px]">{formatCurrency(lead.paid_amount)}</td>
                                            <td className="py-3 px-4 text-right font-black text-red-500 text-[11px]">{formatCurrency(lead.pending_amount)}</td>
                                            <td className="py-3 px-4 text-center">
                                                {lead.refund_status && lead.refund_status !== 'Not Applicable' ? (
                                                    <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">{lead.refund_status}</span>
                                                ) : (
                                                    <span className="text-[9px] font-bold text-slate-400">—</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-right font-black text-purple-600 text-[11px]">
                                                {Number(lead.refund_amount) > 0 ? formatCurrency(lead.refund_amount) : '—'}
                                            </td>
                                            <td className="py-3 px-4 text-center">
                                                <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{lead.status}</span>
                                            </td>
                                            <td className="py-3 px-4 text-slate-500 text-[10px]">{lead.assigned_to_name || '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Pagination */}
                    {!finLeadsLoading && finLeadsTotal > FIN_LEADS_LIMIT && (
                        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex-shrink-0">
                            <span className="text-[10px] text-slate-400 font-bold uppercase">
                                Page {finLeadsPage} of {Math.ceil(finLeadsTotal / FIN_LEADS_LIMIT)} • {finLeadsTotal} records
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    disabled={finLeadsPage <= 1}
                                    onClick={() => { const p = finLeadsPage - 1; setFinLeadsPage(p); fetchFinLeads(finLeadsDomain, finLeadsPayFilter, p); }}
                                    className="px-3 py-1.5 text-[10px] font-black rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                >← Prev</button>
                                <button
                                    disabled={finLeadsPage >= Math.ceil(finLeadsTotal / FIN_LEADS_LIMIT)}
                                    onClick={() => { const p = finLeadsPage + 1; setFinLeadsPage(p); fetchFinLeads(finLeadsDomain, finLeadsPayFilter, p); }}
                                    className="px-3 py-1.5 text-[10px] font-black rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                >Next →</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        )}
        </>
    );
};

// Sub-components
const LeadList = ({ title, data, icon, color, badgeColor, currentPage, setCurrentPage, pageSize, setPageSize, userTier, showRemarks = false, onLeadClick, onRefresh }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showAllRows, setShowAllRows] = useState(false);

    const safeData = Array.isArray(data) ? data : [];
    const q = searchTerm.trim().toLowerCase();
    const filteredData = safeData.filter((lead) => {
        const searchable = [
            lead?.student_name,
            lead?.email,
            lead?.phone,
            lead?.lead_code,
            lead?.status,
            lead?.domain,
            lead?.assigned_to_name,
            lead?.assigned_by_name
        ]
            .map(v => String(v || "").toLowerCase())
            .join(" ");

        return searchable.includes(q);
    });

    const [sortBy, setSortBy] = useState('student_name');
    const [sortOrder, setSortOrder] = useState('asc');

    const sortedData = useMemo(() => {
        return [...filteredData].sort((a, b) => {
            let aVal = a[sortBy];
            let bVal = b[sortBy];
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
    }, [filteredData, sortBy, sortOrder]);

    const totalPages = Math.max(Math.ceil(sortedData.length / pageSize), 1);
    const paginatedData = showAllRows
        ? sortedData
        : sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const enableVerticalScroll =
        (showAllRows && sortedData.length > 10) ||
        (!showAllRows && pageSize > 10 && paginatedData.length > 10);

    useEffect(() => {
        if (currentPage > totalPages) setCurrentPage(totalPages);
    }, [currentPage, totalPages, setCurrentPage]);

    return (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col h-full">
            {/* Header & Search */}
            <div className={`${color} p-4 border-b space-y-3`}>
                <div className="flex justify-between items-center">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        {icon} {title}
                    </h3>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => onRefresh && onRefresh()}
                            className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
                            title="Refresh Table"
                        >
                            <RefreshCcw size={12} />
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setShowAllRows((prev) => !prev);
                                setCurrentPage(1);
                            }}
                            className={`${badgeColor} text-white text-[10px] px-2 py-0.5 rounded-full font-bold hover:opacity-90 transition-opacity`}
                            title={showAllRows ? 'Show paginated rows' : 'Show all rows'}
                        >
                            {filteredData.length}
                        </button>
                    </div>
                </div>
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Search leads..."
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="w-full pl-9 pr-4 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-red-500/20 transition-all shadow-sm"
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
                    </div>
                </div>
            </div>

            {/* Table Body */}
            <div
                className={`flex-grow min-h-[350px] overflow-x-auto ${enableVerticalScroll ? 'max-h-[450px] overflow-y-auto' : ''}`}
            >
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-100 sticky top-0 z-10">
                            <SortHeader label="Student" sortKey="student_name" sortBy={sortBy} sortOrder={sortOrder} setSortBy={setSortBy} setSortOrder={setSortOrder} />
                            <th className="py-3 px-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact</th>
                            <SortHeader label="Status" sortKey="status" sortBy={sortBy} sortOrder={sortOrder} setSortBy={setSortBy} setSortOrder={setSortOrder} className="text-center" />
                            {showRemarks && (
                                <SortHeader label="Remarks" sortKey="remarks" sortBy={sortBy} sortOrder={sortOrder} setSortBy={setSortBy} setSortOrder={setSortOrder} />
                            )}

                            <th className="py-3 px-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Assigned</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {paginatedData.length > 0 ? paginatedData.map(lead => (
                            <tr
                                key={lead.id}
                                onClick={() => {
                                    if (onLeadClick) {
                                        onLeadClick(lead);
                                    } else {
                                        handleLeadClick(lead);
                                    }
                                }}
                                className="hover:bg-slate-50 transition-colors group cursor-pointer"
                            >
                                {/* Name Cell */}
                                <td className="py-3 px-4">
                                    <p className="font-bold text-slate-800 text-[11.5px] whitespace-normal break-words">{lead.student_name}</p>
                                    <p className="text-[8px] text-red-600 font-bold uppercase leading-tight mt-0.5 whitespace-normal break-words">{lead.domain}</p>
                                    <p className="text-[8px] text-slate-400 font-bold uppercase leading-none mt-1">{lead.lead_code || `#${lead.id}`}</p>
                                </td>

                                {/* Email & Phone Cell */}
                                <td className="py-3 px-4">
                                    <div className="flex flex-col gap-0.5">
                                        <div className="flex items-center gap-1.5 text-slate-500">
                                            <span className="text-[10px] font-medium whitespace-normal break-all">{lead.email || '—'}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-slate-700">
                                            <span className="text-[10px] font-bold">{lead.phone}</span>
                                        </div>
                                    </div>
                                </td>

                                {/* Status Cell */}
                                <td className="py-2 px-3 text-center">
                                    <span className="text-[10px] font-black px-2 py-1 rounded uppercase bg-slate-100 text-slate-600 group-hover:bg-white border border-transparent group-hover:border-slate-200 transition-all">
                                        {String(lead.status || lead.primary_status || '').trim() || '—'}
                                    </span>
                                </td>
                                {showRemarks && (
                                    <td className="py-2 px-3">
                                        <p
                                            className="text-[10px] text-slate-600 font-medium whitespace-normal break-words min-w-[100px] leading-tight line-clamp-2"
                                            title={lead.remarks}
                                        >
                                            {lead.remarks || '-'}
                                        </p>
                                    </td>
                                )}

                                {/* Assignment Cell */}
                                <td className="py-2 px-3 text-right">
                                    <p className="text-[9.5px] text-slate-400 font-bold uppercase leading-tight">
                                        {userTier === 'STAFF' ? 'From' : 'To'}
                                    </p>
                                    <p className="text-[10px] text-slate-600 font-black whitespace-normal break-words ml-auto max-w-[100px] leading-tight">
                                        {userTier === 'STAFF' ? (lead.assigned_by_name || 'System') : (lead.assigned_to_name || 'Unassigned')}
                                    </p>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={showRemarks ? 5 : 4} className="py-20 text-center">
                                    <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                                        <AlertCircle size={20} />
                                        <p className="text-xs italic">No matching records found</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {showAllRows ? (
                <div className="p-3 bg-slate-50 border-t flex justify-end">
                    <span className="text-[10px] font-black text-slate-400 uppercase">All {filteredData.length}</span>
                </div>
            ) : (
                <Pagination
                    stats={{ currentPage, totalPages }}
                    onPageChange={setCurrentPage}
                    pageSize={pageSize}
                    pageSizeValue={pageSize}
                    onPageSizeChange={(size) => {
                        setPageSize(Number(size));
                        setCurrentPage(1);
                    }}
                    pageSizeOptions={[5, 10, 20, 50]}
                />
            )}
        </div>
    );
};

const SortHeader = ({ label, sortKey, sortBy, sortOrder, setSortBy, setSortOrder, className = "" }) => {
    const isActive = sortBy === sortKey;
    return (
        <th
            className={`py-3 px-4 cursor-pointer hover:bg-slate-100/50 transition-colors ${className}`}
            onClick={() => {
                if (isActive) {
                    setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                    setSortBy(sortKey);
                    setSortOrder('desc');
                }
            }}
        >
            <div className={`flex items-center gap-1.5 ${className.includes('center') ? 'justify-center' : className.includes('right') ? 'justify-end' : 'justify-start'}`}>
                {label}
                <div className="flex flex-col -gap-1">
                    <ChevronUp size={10} className={isActive && sortOrder === 'asc' ? "text-blue-600" : "text-slate-300"} />
                    <ChevronDown size={10} className={isActive && sortOrder === 'desc' ? "text-blue-600" : "text-slate-300"} />
                </div>
            </div>
        </th>
    );
};

export default Dashboard;
