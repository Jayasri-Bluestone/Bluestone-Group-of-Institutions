import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import Logo from "../../../assets/BGOI Logo.png"
import {
  LayoutDashboard,
  GraduationCap,
  Globe,
  Cpu, Database, Layers, LogOut, Menu, User,
  Briefcase,
  Languages,
  Trophy,
  Baby,
  Rocket,
  Users,
  Search,
  Plus,
  Calendar,
  Bell,
  X,
  Phone,
  ArrowRight,
  AlertCircle,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  ImportIcon,
  BarChart2,
  History,
  Settings,
  MapPin,
  UserCog,
} from "lucide-react";
import {
  FaGraduationCap,
  FaGlobe,
  FaLaptopCode,
  FaBriefcase,
  FaLanguage,
  FaTrophy,
  FaBaby,
  FaRocket,
  FaLayerGroup,
} from "react-icons/fa6";
import * as Fa6Icons from "react-icons/fa6";
import * as MdIcons from "react-icons/md";
import * as IoIcons from "react-icons/io5";
import * as AiIcons from "react-icons/ai";
import * as RiIcons from "react-icons/ri";
import * as BiIcons from "react-icons/bi";
import * as XLSX from "xlsx";
import { API_BASE_URL_PORTAL } from "../../../apiConfig";
import { parseAsIST } from "../../../utils/timeUtils";
import ExcelImportModal from "../Sidebar/ExcelImportModal";

const SETTINGS_PATHS = [
  "/portal/country-details",
  "/portal/user-management",
  "/portal/staff-management",
  "/portal/live-feed",
  "/portal/master",
  "/portal/efficiency",
  "/portal/deleted-enquiries",
  "/portal/location-tracking",
  "/portal/media"
];

const Layout = ({ user, onLogout, onUpdateUser }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showImportModal, setShowImportModal] = useState(false);
  const [showEnquiry, setShowEnquiry] = useState(false);
  const getTier = (u) => {
    if (u?.tier) return u.tier;
    const r = String(u?.role || "").trim();
    if (["Main Admin", "MD", "GM", "Super Admin"].includes(r)) return "SUPER_ADMIN";
    if (["TL", "Coordinator", "Head", "Admin", "Agent Admin", "Franchise"].includes(r)) return "ADMIN";
    if (["Staff", "Agent Staff"].includes(r)) return "STAFF";
    return "STAFF";
  };
  const isSuperAdmin = getTier(user) === "SUPER_ADMIN";
  const isAdminTier = getTier(user) === "ADMIN" || isSuperAdmin;
  const isCoreAdmin = isAdminTier && (user.user_type === 'CORE' || !user.user_type);
  const canEdit = user?.can_edit === 1 || user?.can_edit === true || user?.can_edit === "1";
  const canExportCopy = user?.can_export_copy === 1 || user?.can_export_copy === true || user?.can_export_copy === "1";

  // Security restrictions only apply to Domain Leads and BGI Leads sections inside the CRM where sensitive data resides
  const isProtectedPage = location.pathname.startsWith("/portal/domain") || location.pathname.startsWith("/portal/bgi");

  useEffect(() => {
    if (canExportCopy || showImportModal || showEnquiry || !isProtectedPage) {
      document.body.style.userSelect = "";
      document.body.style.webkitUserSelect = "";
      document.body.style.msUserSelect = "";
      return;
    }

    // Apply strict text-selection styling block
    document.body.style.userSelect = "none";
    document.body.style.webkitUserSelect = "none";
    document.body.style.msUserSelect = "none";

    // Inject temporary custom CSS into document to force user-select: none !important and print blanking
    const styleId = "copy-protection-styles";
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = styleId;
      styleEl.innerHTML = `
        * {
          -webkit-user-select: none !important;
          -moz-user-select: none !important;
          -ms-user-select: none !important;
          user-select: none !important;
        }
        input, textarea, [contenteditable="true"] {
          -webkit-user-select: text !important;
          -moz-user-select: text !important;
          -ms-user-select: text !important;
          user-select: text !important;
        }
        @media print {
          html, body, #root, * {
            display: none !important;
          }
        }
      `;
      document.head.appendChild(styleEl);
    }

    // Dynamic high-security screenshot blur overlay
    const overlayId = "screenshot-blur-overlay";
    let overlayEl = document.getElementById(overlayId);
    if (!overlayEl) {
      overlayEl = document.createElement("div");
      overlayEl.id = overlayId;
      overlayEl.style.position = "fixed";
      overlayEl.style.top = "0";
      overlayEl.style.left = "0";
      overlayEl.style.width = "100vw";
      overlayEl.style.height = "100vh";
      overlayEl.style.backgroundColor = "#020617";
      overlayEl.style.color = "#ef4444";
      overlayEl.style.display = "none";
      overlayEl.style.zIndex = "99999999";
      overlayEl.style.justifyContent = "center";
      overlayEl.style.alignItems = "center";
      overlayEl.style.flexDirection = "column";
      overlayEl.style.fontFamily = "system-ui, sans-serif";
      overlayEl.style.textAlign = "center";
      overlayEl.style.backdropFilter = "blur(12px)";
      overlayEl.innerHTML = `
        <div style="padding: 2rem; border-radius: 1rem; border: 1px solid #1e293b; background: rgba(15, 23, 42, 0.8); box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); max-width: 480px; margin: 10px;">
          <div style="background: rgba(239, 68, 68, 0.1); border-radius: 50%; width: 64px; height: 64px; display: flex; justify-content: center; align-items: center; margin: 0 auto 1.5rem auto;">
            <svg style="width: 32px; height: 32px; color: #ef4444;" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
            </svg>
          </div>
          <h2 style="font-size: 1.5rem; font-weight: 800; color: #f8fafc; margin-bottom: 0.5rem; letter-spacing: -0.025em;">SCREEN CAPTURE PROTECTED</h2>
          <p style="color: #94a3b8; font-size: 0.875rem; margin-bottom: 1.5rem; line-height: 1.5;">This view is protected by Bluestone Security. Content has been hidden to prevent unauthorized screenshots or recording.</p>
          <div style="font-size: 0.75rem; color: #ef4444; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">Access Restricted</div>
        </div>
      `;
      document.body.appendChild(overlayEl);
    }

    const handleFileClick = (e) => {
      if (e.target?.tagName?.toLowerCase() === "input" && e.target?.type === "file") {
        window.isSelectingFile = true;
      }
    };

    let blurTimeout = null;
    const handleBlur = () => {
      if (blurTimeout) clearTimeout(blurTimeout);
      blurTimeout = setTimeout(() => {
        if (window.isSelectingFile) return;
        if (document.hasFocus()) return;
        overlayEl.style.display = "flex";
      }, 150);
    };
    const handleFocus = () => {
      if (blurTimeout) clearTimeout(blurTimeout);
      window.isSelectingFile = false;
      overlayEl.style.display = "none";
    };

    // Helper to report security breaches to administrator
    const reportSecurityViolation = async (actionType, details) => {
      console.log("🔒 [Security Shield] Reporting violation:", actionType, "Details:", details);
      try {
        const response = await fetch(`${API_BASE_URL_PORTAL}/api/security/log-violation`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({ actionType, details }),
        });
        const resData = await response.json();
        console.log("🔒 [Security Shield] Server response:", resData);
      } catch (err) {
        console.error("❌ [Security Shield] Failed to log security violation:", err);
      }
    };

    // Warning alert helper to show toast message throttled
    let lastToastTime = 0;
    const showWarning = (message) => {
      const now = Date.now();
      if (now - lastToastTime > 3000) {
        toast.error(message, { id: "security-warn" });
        lastToastTime = now;
      }
    };

    // Right click menu blocker
    const handleContextMenu = (e) => {
      e.preventDefault();
      showWarning("Security Restriction: Right-click context menu is disabled.");
      reportSecurityViolation("Right-Click Access Attempt", "User right-clicked on screen to open native browser context menu.");
    };

    // Copy/Cut blockers
    const handleCopyCut = (e) => {
      e.preventDefault();
      showWarning("Security Restriction: Copying and cutting content is disabled.");
      reportSecurityViolation("Text Clipboard Attempt", "User attempted to copy or cut text content from page.");
    };

    // Selection start blocker
    const handleSelectStart = (e) => {
      const tagName = e.target?.tagName?.toLowerCase();
      const contentEditable = e.target?.getAttribute("contenteditable");
      if (tagName !== "input" && tagName !== "textarea" && contentEditable !== "true") {
        e.preventDefault();
      }
    };

    const clearClipboard = () => {
      try {
        navigator.clipboard.writeText("Security Protection Alert: Clipboard and screen capture restricted.");
      } catch (e) {}
    };

    // Advanced keyboard shortcut locks
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      const ctrlOrCmd = e.ctrlKey || e.metaKey;

      // PrintScreen Interceptor
      if (e.key === "PrintScreen" || key === "printscreen") {
        e.preventDefault();
        clearClipboard();
        showWarning("Security Restriction: Screen capture and screenshots are prohibited.");
        reportSecurityViolation("PrintScreen Screenshot Attempt", "User pressed the physical PrintScreen key to capture screen content.");
      }

      // 1. Copy, Cut, Select All
      if (ctrlOrCmd && ["c", "x", "a"].includes(key)) {
        const tagName = e.target?.tagName?.toLowerCase();
        const contentEditable = e.target?.getAttribute("contenteditable");
        if (tagName !== "input" && tagName !== "textarea" && contentEditable !== "true") {
          e.preventDefault();
          showWarning(`Security Restriction: Keyboard shortcut Ctrl+${key.toUpperCase()} is disabled.`);
          reportSecurityViolation("Copy/Cut Keyboard Shortcut Attempt", `User pressed Ctrl+${key.toUpperCase()} shortcut keys.`);
        }
      }

      // 2. Printing and Saving page
      if (ctrlOrCmd && ["p", "s"].includes(key)) {
        e.preventDefault();
        showWarning(`Security Restriction: Printing/saving page is prohibited.`);
        reportSecurityViolation("Document Printing/Saving Attempt", `User pressed Ctrl+${key.toUpperCase()} to save or print the page.`);
      }

      // 3. F12 and Developer Tools
      if (e.key === "F12" || (ctrlOrCmd && e.shiftKey && ["i", "j", "c", "k"].includes(key))) {
        e.preventDefault();
        showWarning("Security Restriction: Developer tools shortcut is disabled.");
        reportSecurityViolation("Developer Tools Inspection Attempt", "User pressed shortcut keys to open browser developer tools or elements inspector.");
      }
    };

    // Register active event listeners globally
    window.addEventListener("contextmenu", handleContextMenu, { capture: true });
    window.addEventListener("copy", handleCopyCut, { capture: true });
    window.addEventListener("cut", handleCopyCut, { capture: true });
    window.addEventListener("selectstart", handleSelectStart, { capture: true });
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("blur", handleBlur, { capture: true });
    window.addEventListener("focus", handleFocus, { capture: true });
    window.addEventListener("click", handleFileClick, { capture: true });

    // Clean up on component unmount / update
    return () => {
      document.body.style.userSelect = "";
      document.body.style.webkitUserSelect = "";
      document.body.style.msUserSelect = "";
      
      const styleElToRemove = document.getElementById(styleId);
      if (styleElToRemove) styleElToRemove.remove();

      const overlayToRemove = document.getElementById(overlayId);
      if (overlayToRemove) overlayToRemove.remove();

      window.removeEventListener("contextmenu", handleContextMenu, { capture: true });
      window.removeEventListener("copy", handleCopyCut, { capture: true });
      window.removeEventListener("cut", handleCopyCut, { capture: true });
      window.removeEventListener("selectstart", handleSelectStart, { capture: true });
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      window.removeEventListener("blur", handleBlur, { capture: true });
      window.removeEventListener("focus", handleFocus, { capture: true });
      window.removeEventListener("click", handleFileClick, { capture: true });
      if (blurTimeout) clearTimeout(blurTimeout);
    };
  }, [user, canExportCopy, showImportModal, showEnquiry, isProtectedPage]);

  const searchRef = useRef(null);
  const fileInputRef = useRef(null);
  // UI States
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [globalActiveDomain, setGlobalActiveDomain] = useState(() => {
    return localStorage.getItem('globalActiveDomain') || 'All';
  });

  useEffect(() => {
    localStorage.setItem('globalActiveDomain', globalActiveDomain);
  }, [globalActiveDomain]);

  const [isBgiMenuOpen, setIsBgiMenuOpen] = useState(
    location.pathname.startsWith("/portal/bgi/"),
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(() => {
    return SETTINGS_PATHS.some(p => window.location.pathname.includes(p));
  });
  const [showProfile, setShowProfile] = useState(false);
  const [showNotiPanel, setShowNotiPanel] = useState(false);
  const [openDomainMenus, setOpenDomainMenus] = useState({});
  const [menuRefreshNonce, setMenuRefreshNonce] = useState(0);
  const sessionExpiredRef = useRef(false);
  const lastInteractionRef = useRef(0);
  const idleLogoutTimerRef = useRef(null);
  const idleTimeoutMs = 5 * 60 * 1000;
  const INTERACTION_THROTTLE_MS = 60000; // 1 minute (matching inactivity swiper)
  const SESSION_CHECK_MS = 60000;
  // Data States
  const [masterData, setMasterData] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [agentCompanies, setAgentCompanies] = useState([]);

  useEffect(() => {
    checkSessionExpiry();
    const timer = setInterval(checkSessionExpiry, SESSION_CHECK_MS);
    return () => clearInterval(timer);
  }, []);

  const resetIdleLogoutTimer = () => {
    if (idleLogoutTimerRef.current) {
      clearTimeout(idleLogoutTimerRef.current);
    }

    idleLogoutTimerRef.current = setTimeout(() => {
      if (sessionExpiredRef.current) return;
      sessionExpiredRef.current = true;
      toast.error("You were logged out due to inactivity.");
      onLogout?.();
    }, idleTimeoutMs);
  };

  useEffect(() => {
    const reset = () => {
      lastInteractionRef.current = Date.now();
      resetIdleLogoutTimer();
      trackInteraction();
    };

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart", "touchmove"];
    events.forEach((eventName) => window.addEventListener(eventName, reset));
    resetIdleLogoutTimer();

    return () => {
      if (idleLogoutTimerRef.current) clearTimeout(idleLogoutTimerRef.current);
      events.forEach((eventName) => window.removeEventListener(eventName, reset));
    };
  }, [onLogout]);

  const decodeJwtPayload = (token) => {
    try {
      const base64 = token.split(".")[1];
      if (!base64) return null;
      const normalized = base64.replace(/-/g, "+").replace(/_/g, "/");
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
      return JSON.parse(atob(padded));
    } catch {
      return null;
    }
  };

  // --- INTERACTION TRACKING (Optimized) ---
  const trackInteraction = async () => {
    const now = Date.now();
    if (now - lastInteractionRef.current < INTERACTION_THROTTLE_MS) return;

    lastInteractionRef.current = now;
    try {
      await fetch(`${API_BASE_URL_PORTAL}/api/user/heartbeat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        // We use a body to keep it consistent, though the user is pulled from JWT
        body: JSON.stringify({ interaction: true }),
      });
    } catch (err) {
      console.error("Heartbeat sync failed:", err);
    }
  };

  // Hover-Based Prefetching Logic
  const queryClient = useQueryClient();
  const prefetchRoute = (path, name) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      
      if (path === "/portal/bgi-leads") {
        const url = `${API_BASE_URL_PORTAL}/api/bgi/leads?page=1&limit=15&sortBy=created_at&sortOrder=desc`;
        queryClient.prefetchQuery({
          queryKey: ['fetchCacheBGI', url],
          queryFn: async () => {
            const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
            return { status: r.status, ok: r.ok, json: await r.json().catch(() => ({})) };
          },
          staleTime: 5 * 60 * 1000
        });
      } else if (path.startsWith("/portal/domain/") && name) {
        const url = `${API_BASE_URL_PORTAL}/api/leads/domain/${encodeURIComponent(name)}?page=1&limit=15&sortBy=created_at&sortOrder=desc&status=New`;
        queryClient.prefetchQuery({
          queryKey: ['fetchCache', url],
          queryFn: async () => {
            const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
            return { status: r.status, ok: r.ok, json: await r.json().catch(() => ({})) };
          },
          staleTime: 5 * 60 * 1000
        });
      }
    } catch (e) {
      // Silently fail if prefetching errors out
    }
  };

  const checkSessionExpiry = () => {
    if (sessionExpiredRef.current) return;
    const token = localStorage.getItem("token");
    if (!token) return;
    const payload = decodeJwtPayload(token);
    const exp = payload?.exp ? Number(payload.exp) : null;
    if (!exp) return;
    const now = Math.floor(Date.now() / 1000);
    if (now >= exp) {
      sessionExpiredRef.current = true;
      toast.error("Session expired. Please login again.");
      onLogout?.();
      // No need for explicit navigate("/portal") here as onLogout 
      // updates the parent state which triggers the route guard.
    }
  };

  const validateForm = () => {
    const errors = {};
    const isCollegeContacts = enquiryData.domain === "College Contacts" || enquiryData.domain === "College Contact";
    // Name validation
    if (!enquiryData.firstName.trim()) {
      errors.firstName = isCollegeContacts ? "College name is required" : "First name is required";
    }
    // Last name validation removed - it is now optional
    const phoneRegex = /^\+?[0-9\s-]{7,20}$/;
    if (!enquiryData.phone) {
      errors.phone = "Phone number is required";
    } else if (!phoneRegex.test(enquiryData.phone)) {
      errors.phone = "Enter a valid phone number";
    }
    // Email validation (optional but must be valid if entered)
    if (enquiryData.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(enquiryData.email)) {
        errors.email = "Invalid email format";
      }
    }
    // Domain & Interest validation
    if (!enquiryData.domain) errors.domain = "Please select a domain";
    if (!enquiryData.interested_in && !isCollegeContacts)
      errors.interested_in = "Please select an interest";
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };
  // Notification States
  const [selectedNotiDate, setSelectedNotiDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [visibleNotiMonth, setVisibleNotiMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );
  const [notiDateCounts, setNotiDateCounts] = useState({});
  const [hasNewNoti, setHasNewNoti] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notiTotalCount, setNotiTotalCount] = useState(0);
  const [lastSeenCount, setLastSeenCount] = useState(() => Number(localStorage.getItem(`noti_seen_${new Date().toISOString().slice(0, 7)}`)) || 0);

  useEffect(() => {
    setLastSeenCount(Number(localStorage.getItem(`noti_seen_${visibleNotiMonth}`)) || 0);
  }, [visibleNotiMonth]);

  const unreadNotiCount = Math.max(0, notiTotalCount - lastSeenCount);
  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    domain: user?.domain || "",
    avatar: user?.avatar || null,
    oldPassword: "",
    newPassword: "",
  });
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [showUnlockPassword, setShowUnlockPassword] = useState(false);
  const [unlockError, setUnlockError] = useState("");
  const [enquiryData, setEnquiryData] = useState({
    firstName: "",
    lastName: "",
    passport_number: "",
    email: "",
    phone: "",
    alternate_phone: "",
    domain: "",
    category: "",
    source: "",
    interested_in: "",
    remarks: "",
    college_contacts: []
  });
  const fetchAllNotifications = async () => {
    try {
      // 🔹 FETCH MESSAGES
      const res1 = await fetch(
        `${API_BASE_URL_PORTAL}/api/notifications?date=${selectedNotiDate}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      const data1 = await res1.json();
      const arr = Array.isArray(data1)
        ? data1
        : data1?.id
          ? [data1]
          : [];
      const activeOnly = arr.filter((n) => Number(n.is_active) === 1);
      setNotifications(activeOnly);
      setHasNewNoti(activeOnly.length > 0);
      // 🔹 FETCH CALENDAR
      const res2 = await fetch(
        `${API_BASE_URL_PORTAL}/api/notifications/calendar?month=${visibleNotiMonth}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      if (res2.ok) {
        const data2 = await res2.json();
        const map = {};
        data2.forEach((row) => {
          const raw = row?.date_key || row?.date;
          const formatLocal = (d) =>
            `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          const directDate =
            typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw)
              ? raw
              : "";
          const key =
            directDate
              ? directDate
              : raw
                ? formatLocal(parseAsIST(raw))
                : "No login records";
          if (key) map[key] = Number(row.count || 0);
        });
        setNotiDateCounts(map);
        // calculate total count for bell badge
        const total = Object.values(map).reduce((a, b) => a + b, 0);
        setNotiTotalCount(total);
      }
    } catch (err) {
      console.error("Realtime fetch error:", err);
    }
  };
  useEffect(() => {
    fetchAllNotifications();
  }, [selectedNotiDate, visibleNotiMonth]);
  // --- EXCEL IMPORT LOGIC ---

  const handleExcelImport = () => {
    setShowImportModal(true);
  };
  // --- MASTER DATA & SEARCH LOGIC ---
  useEffect(() => {
    const fetchMaster = async () => {
      const res = await fetch(
        `${API_BASE_URL_PORTAL}/api/master/full-structure`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        },
      );
      if (res.ok) setMasterData(await res.json());
    };
    fetchMaster();
  }, [showEnquiry]);

  useEffect(() => {
    if (isSuperAdmin) {
      fetch(`${API_BASE_URL_PORTAL}/api/master/agent-companies`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
        .then((res) => res.json())
        .then((data) => setAgentCompanies(data))
        .catch((err) => console.error("Failed to fetch companies:", err));
    }
  }, [isSuperAdmin]);
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        const res = await fetch(
          `${API_BASE_URL_PORTAL}/api/search/live?q=${encodeURIComponent(searchQuery)}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          },
        );
        if (res.ok) {
          setSearchResults(await res.json());
          setShowDropdown(true);
        } else {
          setSearchResults([]);
          setShowDropdown(true);
        }
      } else {
        setShowDropdown(false);
      }
    }, 300);
    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);
  useEffect(() => {
    const onDocClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('#profile-menu-container')) {
        setShowProfileMenu(false);
      }
    };
    if (showProfileMenu) {
      document.addEventListener("click", handleOutsideClick);
    }
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [showProfileMenu]);
  useEffect(() => {
    const selectedDomain = masterData.find(
      (d) => d.name === enquiryData.domain,
    );
    setAvailableCategories(selectedDomain?.categories || []);
  }, [enquiryData.domain, masterData]);
  const sortedMasterData = useMemo(() => {
    return [...masterData].sort((a, b) => {
      const aSeq = Number.isFinite(Number(a.sequence)) ? Number(a.sequence) : Number.POSITIVE_INFINITY;
      const bSeq = Number.isFinite(Number(b.sequence)) ? Number(b.sequence) : Number.POSITIVE_INFINITY;
      if (aSeq !== bSeq) return aSeq - bSeq;
      const aName = String(a.name || '');
      const bName = String(b.name || '');
      return aName.localeCompare(bName);
    });
  }, [masterData]);
  const getSlug = (name = "") => {
    const cleanName = String(name || "").trim();
    const normalized = cleanName.toLowerCase().replace(/^bluestone\s+/, "");
    const mapping = {
      "ias academy": "ias",
      techpark: "techpark",
      overseas: "overseas",
      placements: "placements",
      "language hub": "languages",
      "elite sports": "sports",
      preschool: "preschool",
      startup: "startup",
    };
    return mapping[normalized] || normalized.replace(/\s+/g, "-");
  };
  const iconsByName = {
    FaGraduationCap,
    FaGlobe,
    FaLaptopCode,
    FaBriefcase,
    FaLanguage,
    FaTrophy,
    FaBaby,
    FaRocket,
    FaLayerGroup,
  };
  const iconPacksByPrefix = {
    fa6: Fa6Icons,
    md: MdIcons,
    io5: IoIcons,
    ai: AiIcons,
    ri: RiIcons,
    bi: BiIcons,
  };
  const COLORS = [
    { text: "text-blue-600", bg: "bg-blue-50", border: "border-blue-600" },
    { text: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-600" },
    { text: "text-purple-600", bg: "bg-purple-50", border: "border-purple-600" },
    { text: "text-amber-600", bg: "bg-amber-50", border: "border-amber-600" },
    { text: "text-pink-600", bg: "bg-pink-50", border: "border-pink-600" },
    { text: "text-cyan-600", bg: "bg-cyan-50", border: "border-cyan-600" },
    { text: "text-indigo-600", bg: "bg-indigo-50", border: "border-indigo-600" },
    { text: "text-orange-600", bg: "bg-orange-50", border: "border-orange-600" },
    { text: "text-teal-600", bg: "bg-teal-50", border: "border-teal-600" },
    { text: "text-rose-600", bg: "bg-rose-50", border: "border-rose-600" }
  ];
  // Map to remember assigned colors
  const assignedColorsRef = useRef({});
  const getColorThemeForString = (str) => {
    if (!str) return COLORS[0];
    if (assignedColorsRef.current[str]) return assignedColorsRef.current[str];

    const usedCount = Object.keys(assignedColorsRef.current).length;
    const theme = COLORS[usedCount % COLORS.length];
    assignedColorsRef.current[str] = theme;
    return theme;
  };
  const getIcon = (domainName) => {
    const theme = getColorThemeForString(domainName);
    const colorClass = theme.text;
    const icons = {
      "IAS Academy": <GraduationCap size={20} className={colorClass} />,
      Overseas: <Globe size={20} className={colorClass} />,
      Techpark: <Cpu size={20} className={colorClass} />,
      Placements: <Briefcase size={20} className={colorClass} />,
      "Language Hub": <Languages size={20} className={colorClass} />,
      "Elite Sports": <Trophy size={20} className={colorClass} />,
      Preschool: <Baby size={20} className={colorClass} />,
      Startup: <Rocket size={20} className={colorClass} />,
    };
    return icons[domainName] || <Layers size={20} className={colorClass} />;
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
      const status = String(lead.status || '').trim().toLowerCase();

      // Determine the default view based on status
      let viewQuery = '?view=all';
      if (status === 'follow up') viewQuery = '?view=lead-status';
      else if (status.includes('waiting')) viewQuery = '?view=waiting';
      else if (status === 'invalid') viewQuery = '?view=invalid';
      else if (status === 'dropped') viewQuery = '?view=dropped';
      else if (status === 'enrolled') {
        viewQuery = '?view=payment';
      }

      navigate(`/portal/domain/${slug}${viewQuery}`, {
        state: {
          focusLeadId: lead.id,
          focusLeadCode: leadCode
        },
      });
    }
  };
  const getDomainMenuIcon = (domain) => {
    if (domain?.icon_type === "logo" && domain?.logo_url) {
      return (
        <img
          src={domain.logo_url}
          alt={`${domain.name} logo`}
          className="w-5 h-5 rounded object-cover border border-slate-200"
        />
      );
    }
    if (domain?.icon_type === "react_icon" && domain?.icon_name) {
      let IconComp = FaLayerGroup;
      if (domain.icon_name.includes(":")) {
        const [pack, iconName] = domain.icon_name.split(":");
        IconComp = iconPacksByPrefix[pack]?.[iconName] || FaLayerGroup;
      } else {
        // Backward compatibility for old saved values like "FaGlobe"
        IconComp = iconsByName[domain.icon_name] || FaLayerGroup;
      }
      const theme = getColorThemeForString(domain.name);
      return {
        icon: <IconComp size={20} className={theme.text} />,
        colorClass: theme.text,
        bgClass: theme.bg,
        borderClass: theme.border
      };
    }
    const theme = getColorThemeForString(domain?.name);
    return {
      icon: getIcon(domain?.name),
      colorClass: theme.text,
      bgClass: theme.bg,
      borderClass: theme.border
    };
  };
  const buildCalendarDays = (monthStr) => {
    const [year, month] = monthStr.split("-").map(Number);
    const firstDay = new Date(year, month - 1, 1);
    const startWeekday = firstDay.getDay();
    const totalDays = new Date(year, month, 0).getDate();
    const cells = [];
    for (let i = 0; i < startWeekday; i += 1) cells.push(null);
    for (let day = 1; day <= totalDays; day += 1) {
      const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push(dateKey);
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  };
  const monthLabel = (() => {
    const [y, m] = visibleNotiMonth.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleString([], {
      month: "long",
      year: "numeric",
    });
  })();
  const getUserDomains = (domainStr) => {
    if (!domainStr) return [];
    return domainStr.split(',').map(d => d.trim().toLowerCase()).filter(Boolean);
  };
  const userDomainsList = getUserDomains(user?.domain);
  // Check if a master domain name belongs to the user (case-insensitive, handles aliases)
  const isUserDomain = (domainName = '') => {
    if (!domainName) return false;
    const lower = domainName.toLowerCase();

    // Exact match or contains (e.g. "IAS Academy" matches "IAS")
    return userDomainsList.some(ud => {
      if (!ud) return false;
      const udLower = ud.toLowerCase();

      // Basic check
      if (lower === udLower || udLower.includes(lower) || lower.includes(udLower)) return true;

      // Cleanup prefixes for more robust matching
      const cleanLower = lower.replace(/^(bluestone|bgoi)\s+/i, '').trim();
      const cleanUd = udLower.replace(/^(bluestone|bgoi)\s+/i, '').trim();

      if (cleanLower === cleanUd || cleanUd.includes(cleanLower) || cleanLower.includes(cleanUd)) return true;

      // Special common abbreviations
      if (cleanLower === 'ias' && cleanUd.includes('academy')) return true;
      if (cleanUd === 'ias' && cleanLower.includes('academy')) return true;

      return false;
    });
  };
  const getDefaultEnquiryDomain = () => {
    const raw = String(user?.domain || '').trim();
    const normalized = raw.toLowerCase();
    if (!raw || normalized === 'all') {
      return masterData[0]?.name || '';
    }
    const first = raw.split(',').map(s => s.trim()).filter(Boolean)[0] || '';
    if (!first) return masterData[0]?.name || '';
    const firstNormalized = first.toLowerCase().replace(/^bluestone\s+/, '');
    const match = masterData.find((d) => {
      const nameNormalized = String(d.name || '').toLowerCase().replace(/^bluestone\s+/, '');
      return nameNormalized === firstNormalized;
    });
    return match?.name || masterData[0]?.name || '';
  };
  const accessibleEnquiryDomains = useMemo(() => {
    return sortedMasterData.filter(d => isSuperAdmin || isUserDomain(d.name));
  }, [sortedMasterData, isSuperAdmin, isUserDomain]);

  useEffect(() => {
    // If there's only one accessible domain, force it as the default
    if (accessibleEnquiryDomains.length === 1) {
      const onlyDomain = accessibleEnquiryDomains[0].name;
      if (enquiryData.domain !== onlyDomain) {
        setEnquiryData(prev => ({ ...prev, domain: onlyDomain }));
      }
      return;
    }

    if (enquiryData.domain) return;
    const fallback = getDefaultEnquiryDomain();
    if (fallback) {
      setEnquiryData((prev) => ({ ...prev, domain: fallback }));
    }
  }, [accessibleEnquiryDomains, masterData, user?.domain, enquiryData.domain]);

  const isAgent = useMemo(() => {
    return user?.user_type === 'AGENT' || String(user?.role || '').toLowerCase().includes('agent');
  }, [user]);

  const dynamicMenu = [
    {
      name: "Dashboard",
      path: "/portal/dashboard",
      icon: { icon: <LayoutDashboard size={20} className="text-red-600" />, colorClass: "text-red-600", bgClass: "bg-red-50", borderClass: "border-red-600" },
      visible: true,
    },
    ...sortedMasterData.map((d) => {
      let displayName = d.name;
      if (isAgent && user?.company_name) {
        displayName = user.company_name;
      }
      const isVisible = (isSuperAdmin || isUserDomain(d.name)) && 
                        (globalActiveDomain === 'All' || getSlug(globalActiveDomain) === getSlug(d.name));
      return {
        name: displayName,
        path: `/portal/domain/${getSlug(d.name)}`,
        icon: getDomainMenuIcon(d),
        visible: isVisible,
      };
    }),
    {
      name: "Country Details",
      path: "/portal/country-details",
      icon: { icon: <Globe size={20} className="text-pink-600" />, colorClass: "text-pink-600", bgClass: "bg-pink-50", borderClass: "border-pink-600" },
      visible: isSuperAdmin || Number(user?.show_country_menu) === 1,
    },
    {
      name: "User Management",
      path: "/portal/user-management",
      icon: { icon: <Users size={20} className="text-blue-600" />, colorClass: "text-blue-600", bgClass: "bg-blue-50", borderClass: "border-blue-600" },
      visible: isAdminTier,
    },
    {
      name: "Notifications Management",
      path: "/portal/live-feed",
      icon: { icon: <Bell size={20} className="text-amber-600" />, colorClass: "text-amber-600", bgClass: "bg-amber-50", borderClass: "border-amber-600" },
      visible: isCoreAdmin,
    },
    {
      name: "Master",
      path: "/portal/master",
      icon: { icon: <Database size={20} className="text-emerald-600" />, colorClass: "text-emerald-600", bgClass: "bg-emerald-50", borderClass: "border-emerald-600" },
      visible: isSuperAdmin,
    },
    {
      name: "Media Management",
      path: "/portal/media",
      icon: { icon: <Fa6Icons.FaImages size={20} className="text-cyan-600" />, colorClass: "text-cyan-600", bgClass: "bg-cyan-50", borderClass: "border-cyan-600" },
      visible: isAdminTier,
    },
    {
      name: "User Efficiency",
      path: "/portal/efficiency",
      icon: {
        icon: <BarChart2 size={20} className="text-indigo-600" />,
        colorClass: "text-indigo-600",
        bgClass: "bg-indigo-50",
        borderClass: "border-indigo-600"
      },
      visible: isSuperAdmin,
    },
    {
      name: "Deleted Enquiries",
      path: "/portal/deleted-enquiries",
      icon: {
        icon: <History size={20} className="text-red-500" />,
        colorClass: "text-red-500",
        bgClass: "bg-red-50",
        borderClass: "border-red-500"
      },
      visible: isSuperAdmin,
    },
    {
      name: "Staff Management",
      path: "/portal/staff-management",
      icon: {
        icon: <UserCog size={20} className="text-violet-600" />,
        colorClass: "text-violet-600",
        bgClass: "bg-violet-50",
        borderClass: "border-violet-600"
      },
      visible: isSuperAdmin,
    },
    {
      name: "Location Tracking",
      path: "/portal/location-tracking",
      icon: {
        icon: <MapPin size={20} className="text-teal-600" />,
        colorClass: "text-teal-600",
        bgClass: "bg-teal-50",
        borderClass: "border-teal-600"
      },
      visible: isSuperAdmin,
    },
  ].filter((item) => item.visible);

  const bgiSubMenu = [
    { name: "All Enquiries (New)", path: "/portal/bgi/all-enquiry" },
    { name: "All Leads Status (Confirmed Leads)", path: "/portal/bgi/lead-status" },
    { name: "Waiting for Confirmation", path: "/portal/bgi/waiting-confirmation" },
    { name: "Enrollment Status", path: "/portal/bgi/payment-status" },
    { name: "Dropped Leads", path: "/portal/bgi/dropped-leads" },
    { name: "Invalid Enquiries", path: "/portal/bgi/invalid-enquiries" },
  ];
  const buildDomainSubMenu = (domainPath, domainName) => {
    const qp = new URLSearchParams(location.search);
    const currentCompany = qp.get('company');
    const compParam = (domainName === 'Lead Center' && currentCompany) ? `&company=${encodeURIComponent(currentCompany)}` : '';

    if (domainName && (domainName.toLowerCase() === 'franchise' || domainName.toLowerCase() === 'college contacts' || domainName.toLowerCase() === 'college contact')) {
      return [
        { name: "New", path: `${domainPath}?view=all${compParam}` },
        { name: "Contacted", path: `${domainPath}?view=contacted${compParam}` },
        { name: "Waiting for Confirmation", path: `${domainPath}?view=waiting${compParam}` },
        { name: "Confirmed", path: `${domainPath}?view=confirmed${compParam}` },
        { name: "Interested", path: `${domainPath}?view=interested${compParam}` },
        { name: "Not Interested", path: `${domainPath}?view=not-interested${compParam}` },
        { name: "Dropped", path: `${domainPath}?view=dropped${compParam}` },
      ];
    }

    return [
      { name: "All Enquiries (New)", path: `${domainPath}?view=all${compParam}` },
      { name: "All Leads Status (Confirmed Leads)", path: `${domainPath}?view=lead-status${compParam}` },
      { name: "Waiting for Confirmation", path: `${domainPath}?view=waiting${compParam}` },
      { name: "Enrollment Status", path: `${domainPath}?view=payment${compParam}` },
      { name: "Dropped Leads", path: `${domainPath}?view=dropped${compParam}` },
      { name: "Invalid Enquiries", path: `${domainPath}?view=invalid${compParam}` },
    ];
  };

  const isSubMenuPathActive = (subPath) => {
    const [pathOnly, queryOnly = ""] = subPath.split("?");
    if (location.pathname !== pathOnly) return false;
    if (!queryOnly) return true;
    const activeQs = new URLSearchParams(location.search);
    const subQs = new URLSearchParams(queryOnly);
    for (const [key, value] of subQs.entries()) {
      if (activeQs.get(key) !== value) return false;
    }
    return true;
  };
  const triggerMenuRefresh = () => {
    setMenuRefreshNonce((prev) => prev + 1);
  };
  useEffect(() => {
    const isSettingsActive = SETTINGS_PATHS.some(p => location.pathname.startsWith(p));
    if (isSettingsActive) {
      setIsSettingsOpen(true);
      setIsBgiMenuOpen(false);
      setOpenDomainMenus({});
    }
  }, [location.pathname]);
  useEffect(() => {
    if (location.pathname.startsWith("/portal/bgi/")) {
      setIsBgiMenuOpen(true);
      setOpenDomainMenus({});
      setIsSettingsOpen(false);
    }
  }, [location.pathname]);
  useEffect(() => {
    if (!location.pathname.startsWith("/portal/domain/")) return;
    const pathParts = location.pathname.split("/").filter(Boolean);
    const domainRootPath = `/${pathParts.slice(0, 3).join("/")}`;
    setOpenDomainMenus({ [domainRootPath]: true });
    setIsBgiMenuOpen(false);
    setIsSettingsOpen(false);
  }, [location.pathname]);

  // Handle sidebar state reset for direct portal links
  useEffect(() => {
    const isDomain = location.pathname.startsWith("/portal/domain/");
    const isBgi = location.pathname.startsWith("/portal/bgi/");
    const isSettingsActive = SETTINGS_PATHS.some(p => location.pathname.startsWith(p));
    if (!isDomain && !isBgi && !isSettingsActive) {
      setOpenDomainMenus({});
      setIsBgiMenuOpen(false);
      setIsSettingsOpen(false);
    }
  }, [location.pathname]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    // 1. Run Validation
    if (!validateForm()) {
      // Scroll to the first error or show a toast if you have one
      toast.error("Please fix form errors before submitting");
      return;
    }
    if (!enquiryData.category) {
      setValidationErrors(prev => ({
        ...prev,
        category: "Please select a category"
      }));
      return;
    }
    // 2. Start Loading State
    setIsSubmitting(true);
    const isStaff = getTier(user) === "STAFF";
    const payload = {
      ...enquiryData,
      student_name: `${enquiryData.firstName} ${enquiryData.lastName}`.trim(),
      passport_number: enquiryData.passport_number,
      assigned_to: isStaff ? user.id : null,
      assigned_to_name: isStaff ? user.name : null,
      assigned_by: isStaff ? user.id : null,
      assigned_by_name: isStaff ? user.name : null,
      company_name: user.company_name || null,
      source_type: (user.user_type === 'AGENT' || String(user.role || '').toLowerCase().includes('agent')) ? 'Agent' : (user.user_type === 'FRANCHISE') ? 'Franchise' : 'Own'
    };
    
    delete payload.firstName;
    delete payload.lastName;

    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`, // Ensure token is included
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        toast.success("Lead successfully added");
        setShowEnquiry(false);
        // Reset form
        setEnquiryData({
          firstName: "",
          lastName: "",
          passport_number: "",
          email: "",
          phone: "",
          alternate_phone: "",
          domain: "",
          source: "",
          category: "",
          interested_in: "",
          remarks: "",
        });
        setValidationErrors({}); // Clear any leftover error messages
      } else {
        const errorData = await res.json();
        toast.error(errorData.message || "Failed to add lead");
      }
    } catch (error) {
      console.error("Submission error:", error);
      toast.error("Server connection failed. Please try again.");
    } finally {
      // 3. Stop Loading State
      setIsSubmitting(false);
    }
  };
  useEffect(() => {
    const interval = setInterval(() => {
      fetchAllNotifications(); // ✅ FULL REFRESH
    }, 300000); // every 5 min
    return () => clearInterval(interval);
  }, [selectedNotiDate, visibleNotiMonth]);
  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    const body = {
      name: profileData.name,
      phone: profileData.phone,
      avatarBase64: profileData.avatar,
      oldPassword: profileData.oldPassword,
      newPassword: profileData.newPassword,
    };
    const res = await fetch(`${API_BASE_URL_PORTAL}/api/auth/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const json = await res.json();
      localStorage.setItem("user", JSON.stringify(json.user));
      if (onUpdateUser) onUpdateUser(json.user);
      setShowProfile(false);
      toast.success("Profile updated");
    } else {
      const err = await res.json().catch(() => ({}));
      toast.error(err.msg || err.error || "Profile update failed");
    }
  };
  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!unlockPassword) {
      setUnlockError("Please enter your password");
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/auth/verify-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ password: unlockPassword }),
      });
      if (res.ok) {
        setIsLocked(false);
        setUnlockPassword("");
        setUnlockError("");
      } else {
        setUnlockError("Incorrect password");
      }
    } catch (err) {
      setUnlockError("Failed to verify password");
    }
  };
  const todayKey = new Date().toISOString().split("T")[0];
  const todayNotiCount = Number(notiDateCounts[todayKey] || 0);
  return (
    <>
      {isLocked && (
        <div className="fixed inset-0 bg-slate-900 flex flex-col items-center justify-center z-[200] p-4 text-white">
          <div className="bg-slate-800 p-8 rounded-2xl shadow-2xl max-w-sm w-full text-center">
            <div className="w-24 h-24 bg-slate-700 rounded-full mx-auto mb-4 overflow-hidden border-4 border-slate-600 flex items-center justify-center">
              {user?.avatar ? (
                <img src={user.avatar} alt="p" className="w-full h-full object-cover" />
              ) : (
                <User size={40} className="text-slate-400" />
              )}
            </div>
            <h2 className="text-2xl font-bold mb-2">{user?.name}</h2>
            <p className="text-slate-400 mb-6 text-sm">{user?.email}</p>
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="relative">
                <input
                  type={showUnlockPassword ? "text" : "password"}
                  placeholder="Enter password to unlock"
                  value={unlockPassword}
                  onChange={(e) => {
                    setUnlockPassword(e.target.value);
                    setUnlockError("");
                  }}
                  className={`w-full p-3 pr-10 rounded-lg bg-slate-900 border ${unlockError ? 'border-red-500' : 'border-slate-700'} text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500`}
                  autoFocus
                />
                <button
                  type="button"
                  className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-200 transition-colors"
                  onClick={() => setShowUnlockPassword(!showUnlockPassword)}
                >
                  {showUnlockPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
                {unlockError && <p className="text-red-500 text-xs mt-1 text-left">{unlockError}</p>}
              </div>
              <button
                type="submit"
                className="w-full bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-700 transition-colors"
              >
                Unlock
              </button>
            </form>
            <div className="mt-6 text-sm text-slate-400">
              Not you? <button onClick={onLogout} className="text-red-400 hover:text-red-300">Sign in as different user</button>
            </div>
          </div>
        </div>
      )}
      <div
        className="portal-theme flex h-screen bg-red-50 overflow-hidden font-sans"
        onClickCapture={trackInteraction}
      >
        {/* Sidebar */}
        <aside
          onMouseEnter={() => setIsSidebarOpen(true)}
          onMouseLeave={() => setIsSidebarOpen(false)}
          className={`${isSidebarOpen ? "w-68" : "w-20"} bg-white border-r border-slate-200 text-slate-800 flex flex-col transition-all duration-300 shrink-0 z-50 shadow-sm overflow-hidden`}
        >
          <div className={`p-6 flex items-center ${isSidebarOpen ? "justify-between" : "justify-center"} border-b border-slate-100`}>
            <img src={Logo} className={`w-[80%] h-full tracking-tight ${!isSidebarOpen && "hidden"}`} />
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="text-slate-40 hover:text-slate-500"
            >
              {isSidebarOpen ? <ChevronLeft size={35} /> : <Menu size={30} />}
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto py-4 space-y-1">
            {dynamicMenu
              .filter((item) => item.path === "/portal/dashboard" && item.visible)
              .map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={triggerMenuRefresh}
                  onMouseEnter={() => prefetchRoute(item.path, item.name)}
                  className={`flex items-center ${isSidebarOpen ? "gap-4 px-6" : "justify-center px-0"} py-3 transition-all ${location.pathname === item.path ? `${item.icon.bgClass} ${item.icon.colorClass} border-r-4 ${item.icon.borderClass}` : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
                >
                  <div
                    className={
                      location.pathname === item.path
                        ? item.icon.colorClass
                        : "text-slate-400 group-hover:text-slate-600"
                    }
                  >
                    {item.icon.icon}
                  </div>
                  {isSidebarOpen && (
                    <span className={`text-sm font-medium ${location.pathname === item.path || isSidebarOpen ? (location.pathname === item.path ? item.icon.colorClass : "text-slate-600 hover:text-slate-900") : ""}`}>{item.name}</span>
                  )}
                </Link>
              ))}
            {((isAdminTier || userDomainsList.length > 1) && !isAgent && globalActiveDomain === 'All') && (
              <div>
                <button
                  onClick={() => {
                    if (!isSidebarOpen) setIsSidebarOpen(true);
                    setIsBgiMenuOpen((prev) => {
                      const next = !prev;
                      if (next) setOpenDomainMenus({});
                      return next;
                    });
                  }}
                  className={`w-full flex items-center ${isSidebarOpen ? "gap-4 px-6" : "justify-center px-0"} py-3 transition-all ${location.pathname.startsWith("/portal/bgi/")
                    ? "bg-red-50 text-red-600 border-r-4 border-red-600"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  <div className={location.pathname.startsWith("/portal/bgi/") ? "text-red-500" : "text-slate-400"}>
                    <Layers size={20} />
                  </div>
                  {isSidebarOpen && (
                    <>
                      <span className="text-sm font-medium flex-1 text-left">
                        Bluestone Group of Institutions
                      </span>
                      {isBgiMenuOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </>
                  )}
                </button>
                {isSidebarOpen && isBgiMenuOpen && (
                  <div className="ml-12 mr-3 mt-1 space-y-1">
                    {bgiSubMenu.map((sub) => (
                      <Link
                        key={sub.path}
                        to={sub.path}
                        onClick={triggerMenuRefresh}
                        onMouseEnter={() => prefetchRoute(sub.path, sub.name)}
                        className={`block px-3 py-2 rounded-lg text-xs font-bold transition-all ${isSubMenuPathActive(sub.path)
                          ? "bg-red-100 text-red-700"
                          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          }`}
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                )}

              </div>

            )}
            {dynamicMenu
              .filter((item) => item.path !== "/portal/dashboard" && !SETTINGS_PATHS.includes(item.path) && item.visible)
              .map((item) => {
                const isDomainMenu = item.path.startsWith("/portal/domain/");
                if (!isDomainMenu) {
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={triggerMenuRefresh}
                      onMouseEnter={() => prefetchRoute(item.path, item.name)}
                      className={`flex items-center ${isSidebarOpen ? "gap-4 px-6" : "justify-center px-0"} py-3 transition-all ${location.pathname === item.path ? `${item.icon.bgClass} ${item.icon.colorClass} border-r-4 ${item.icon.borderClass}` : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                    >
                      <div
                        className={
                          location.pathname === item.path ? item.icon.colorClass : "text-slate-400 group-hover:text-slate-600"
                        }
                      >
                        {item.icon.icon}
                      </div>
                      {isSidebarOpen && <span className={`text-sm font-medium ${location.pathname === item.path ? item.icon.colorClass : "text-slate-600"}`}>{item.name}</span>}
                    </Link>
                  );
                }
                const domainSubMenu = buildDomainSubMenu(item.path, item.name);
                const isCurrentDomain = location.pathname === item.path;
                const isDomainGroupActive = location.pathname.startsWith(item.path);
                const isOpen = !!openDomainMenus[item.path];
                const defaultDomainPath = `${item.path}?view=all`;
                if (!isSidebarOpen) {
                  return (
                    <Link
                      key={item.path}
                      to={defaultDomainPath}
                      onClick={triggerMenuRefresh}
                      onMouseEnter={() => prefetchRoute(defaultDomainPath, item.name)}
                      className={`flex items-center justify-center px-2 py-3 transition-all border-l-4 ${!isSuperAdmin ? 'select-none' : ''} ${isDomainGroupActive ? `${item.icon.bgClass} ${item.icon.colorClass} ${item.icon.borderClass}` : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 border-transparent"
                        }`}
                      title={item.name}
                    >
                      <div className={isDomainGroupActive ? item.icon.colorClass : "text-slate-400 group-hover:text-slate-600"}>
                        {item.icon.icon}
                      </div>
                    </Link>
                  );
                }
                return (
                  <div key={item.path}>
                    <div
                      className={`w-full flex items-center px-6 py-3 transition-all ${isDomainGroupActive ? `${item.icon.bgClass} ${item.icon.colorClass} border-r-4 ${item.icon.borderClass}` : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                    >
                      <Link
                        to={defaultDomainPath}
                        onClick={() => {
                          setOpenDomainMenus({ [item.path]: true });
                          setIsBgiMenuOpen(false);
                        }}
                        onMouseEnter={() => prefetchRoute(defaultDomainPath, item.name)}
                        className="flex items-center gap-4 flex-1 text-left"
                      >
                        <div className={isDomainGroupActive ? item.icon.colorClass : "text-slate-400 group-hover:text-slate-600"}>{item.icon.icon}</div>
                        <span className={`text-sm font-medium ${isDomainGroupActive ? item.icon.colorClass : "text-slate-600"}`}>{item.name}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenDomainMenus(isOpen ? {} : { [item.path]: true });
                          setIsBgiMenuOpen(false);
                        }}
                        className="px-2 py-1"
                        aria-label={isOpen ? "Collapse domain menu" : "Expand domain menu"}
                      >
                        {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                    </div>
                    {isOpen && (
                      <div className="ml-12 mr-3 mt-1 space-y-1">
                        {domainSubMenu.map((sub) => (
                          <Link
                            key={sub.path}
                            to={sub.path}
                            onClick={triggerMenuRefresh}
                            onMouseEnter={() => prefetchRoute(sub.path, item.name)}
                            className={`block px-3 py-2 rounded-lg text-xs font-bold transition-all ${isSubMenuPathActive(sub.path)
                              ? "bg-red-100 text-red-700"
                              : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                              }`}
                          >
                            {sub.name}
                          </Link>
                        ))}

                        {item.name === 'Lead Center' && isSuperAdmin && agentCompanies.length > 0 && (
                          <div className="pt-2 border-t border-slate-100 mt-2" />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

            {(() => {
              const settingsMenuItems = dynamicMenu.filter(item => SETTINGS_PATHS.includes(item.path));
              const isSettingsActive = SETTINGS_PATHS.some(p => location.pathname.startsWith(p));
              if (settingsMenuItems.length === 0) return null;

              return (
                <div>
                  {!isSidebarOpen ? (
                    <button
                      onClick={() => {
                        setIsSidebarOpen(true);
                        setIsSettingsOpen(true);
                        setIsBgiMenuOpen(false);
                        setOpenDomainMenus({});
                      }}
                      className={`w-full flex items-center justify-center py-3 transition-all border-l-4 ${isSettingsActive
                        ? "bg-indigo-50 text-indigo-600 border-indigo-600"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 border-transparent"
                        }`}
                      title="Settings"
                    >
                      <div className={isSettingsActive ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-600"}>
                        <Settings size={20} />
                      </div>
                    </button>
                  ) : (
                    <div>
                      <button
                        onClick={() => {
                          setIsSettingsOpen((prev) => {
                            const next = !prev;
                            if (next) {
                              setIsBgiMenuOpen(false);
                              setOpenDomainMenus({});
                            }
                            return next;
                          });
                        }}
                        className={`w-full flex items-center gap-4 px-6 py-3 transition-all ${isSettingsActive
                          ? "bg-indigo-50 text-indigo-600 border-r-4 border-indigo-600"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          }`}
                      >
                        <div className={isSettingsActive ? "text-indigo-500" : "text-slate-400"}>
                          <Settings size={20} />
                        </div>
                        <span className="text-sm font-medium flex-1 text-left">
                          Settings
                        </span>
                        {isSettingsOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                      {isSettingsOpen && (
                        <div className="ml-12 mr-3 mt-1 space-y-1">
                          {settingsMenuItems.map((sub) => {
                            const isSubActive = location.pathname.startsWith(sub.path);
                            return (
                              <Link
                                key={sub.path}
                                to={sub.path}
                                onClick={triggerMenuRefresh}
                                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold transition-all ${isSubActive
                                  ? `${sub.icon.bgClass} ${sub.icon.colorClass}`
                                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                                  }`}
                              >
                                <div className={isSubActive ? sub.icon.colorClass : "text-slate-400"}>
                                  {sub.icon?.icon && React.cloneElement(sub.icon.icon, { size: 16 })}
                                </div>
                                <span>{sub.name}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </nav>
          <div className="p-4 border-t border-slate-200">
            <button
              onClick={onLogout}
              className={`flex items-center ${isSidebarOpen ? "gap-4 px-6" : "justify-center px-0"} py-3 w-full text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all`}
            >
              <LogOut size={20} />
              {isSidebarOpen && (
                <span className="text-sm font-bold">Sign Out</span>
              )}
            </button>
          </div>
        </aside>
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white border-b flex items-center justify-between px-8 shrink-0 shadow-sm z-40">
            {/* Side toggle button removed from header as sidebar is now always visible in mini-mode */}
            {/* Domain Switcher & Search */}
            <div className="flex items-center gap-4 flex-1 max-w-2xl relative">
              <div className="relative shrink-0">
                 <select
                    value={globalActiveDomain}
                    onChange={(e) => {
                      const newDomain = e.target.value;
                      setGlobalActiveDomain(newDomain);
                      if (isProtectedPage && location.pathname.startsWith("/portal/domain")) {
                          if (newDomain !== 'All') {
                              navigate(`/portal/domain/${getSlug(newDomain)}`);
                          } else {
                              navigate(`/portal/dashboard`);
                          }
                      }
                    }}
                    className="appearance-none bg-slate-50 border border-slate-200 text-slate-800 font-bold py-2.5 pl-4 pr-10 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/50 hover:bg-slate-100 transition-all cursor-pointer shadow-sm text-sm"
                 >
                    <option value="All">All Domains (BGI)</option>
                    {accessibleEnquiryDomains.map(d => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                 </select>
                 <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                    <ChevronDown size={16} />
                 </div>
              </div>
              
              <div
                className="flex items-center flex-1 relative"
                ref={searchRef}
              >
              <Search
                className="absolute left-3 top-2.5 text-gray-400"
                size={18}
              />
              <input
                type="text"
                placeholder="Search globally (ID, Name.  & Phone)"
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border rounded-lg text-sm outline-none focus:ring-2 ring-red-500/10 transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.length >= 2 && setShowDropdown(true)}
              />
              {showDropdown && (
                <div className="absolute top-full left-0 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden z-[100]">
                  {searchResults.length > 0 ? (
                    <>
                      <div className="p-2 bg-slate-50 border-b">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
                          Matching Leads
                        </p>
                      </div>
                      <div className="max-h-72 overflow-y-auto">
                        {searchResults.map((lead) => (
                          <button
                            key={lead.id}
                            onClick={() => handleLeadClick(lead)}
                            className="w-full text-left p-3 hover:bg-red-50 border-b last:border-0 flex items-center justify-between group transition-colors"
                          >
                            <div>
                              <p className="text-sm font-bold text-slate-800 group-hover:text-red-700">
                                {lead.student_name}
                              </p>
                              <div className="flex items-center gap-2 text-[10px] text-slate-500 font-medium">
                                <span className="text-slate-400 font-black">{lead.lead_code || `#${lead.id}`}</span>
                                <span className="text-slate-300">|</span>
                                <span className="flex items-center gap-0.5">
                                  <Phone size={10} /> {lead.phone}
                                </span>
                                <span className="text-slate-300">|</span>
                                <span className="uppercase text-red-600 font-bold">
                                  {lead.domain}
                                </span>
                              </div>
                            </div>
                            <ArrowRight
                              size={14}
                              className="text-slate-300 group-hover:text-red-500 group-hover:translate-x-1 transition-all"
                            />
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="p-6 text-center">
                      <p className="text-sm text-slate-400 italic">
                        No results found
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
            </div>

            <div className="flex items-center gap-4 ml-4">
              {/* IMPORT & ENQUIRY */}
              <button
                onClick={handleExcelImport}
                className="flex items-center justify-center p-2.5 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-all shadow-sm"
                title="Import Leads"
              >
                <ImportIcon size={20} />
              </button>
              <button
                onClick={() => setShowEnquiry(true)}
                className="bg-red-600 text-white p-2 font-bold rounded-xl flex items-center justify-center shadow-lg shadow-red-500/20 hover:bg-red-700 transition-all"
                title="New Enquiry Form"
              > Enquiry Form
              </button>
              {/* NOTIFICATION BELL */}
              <div
                className="relative"
                onMouseLeave={() => setShowNotiPanel(false)}
              >
                <button
                  onMouseEnter={() => {
                    setShowNotiPanel(true);
                    setHasNewNoti(false); // ✅ clear notification dot
                    const currentKey = `noti_seen_${visibleNotiMonth}`;
                    localStorage.setItem(currentKey, notiTotalCount.toString());
                    setLastSeenCount(notiTotalCount);
                  }}
                  className={`relative p-2 rounded-full transition-all ${showNotiPanel ? "bg-red-50 text-red-600" : "hover:bg-slate-100 text-slate-500"}`}
                >
                  <Bell size={20} />
                  {unreadNotiCount > 0 ? (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center border border-white">
                      {unreadNotiCount > 99 ? "99+" : unreadNotiCount}
                    </span>
                  ) : hasNewNoti ? (
                    <span className="absolute top-0 right-0 min-w-[12px] h-[12px] rounded-full bg-red-600 border border-white"></span>
                  ) : null}
                </button>
                {showNotiPanel && (
                  <div className="absolute top-full right-0 w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[110] overflow-hidden animate-in fade-in zoom-in duration-200">
                    {/* Header with Date Picker */}
                    <div className="p-4 bg-slate-900">
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center gap-2">
                          <Calendar size={14} className="text-red-400" />
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Live Updates
                          </span>
                        </div>
                        {selectedNotiDate ===
                          new Date().toISOString().split("T")[0] && (
                            <span className="text-[9px] bg-red-600 text-white px-2 py-0.5 rounded-full font-bold">
                              TODAY
                            </span>
                          )}
                      </div>
                      <div className="bg-slate-800 rounded-lg p-2">
                        <div className="flex items-center justify-between mb-2">
                          <button
                            onClick={() => {
                              const [y, m] = visibleNotiMonth
                                .split("-")
                                .map(Number);
                              const d = new Date(y, m - 2, 1);
                              setVisibleNotiMonth(
                                `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
                              );
                            }}
                            className="p-1 text-slate-300 hover:text-white"
                          >
                            <ChevronLeft size={14} />
                          </button>
                          <p className="text-[11px] font-black text-white">
                            {monthLabel}
                          </p>
                          <button
                            onClick={() => {
                              const [y, m] = visibleNotiMonth
                                .split("-")
                                .map(Number);
                              const d = new Date(y, m, 1);
                              setVisibleNotiMonth(
                                `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
                              );
                            }}
                            className="p-1 text-slate-300 hover:text-white"
                          >
                            <ChevronRight size={14} />
                          </button>
                        </div>
                        <div className="grid grid-cols-7 gap-1 text-[9px] text-slate-400 font-bold mb-1">
                          {["S", "M", "T", "W", "T", "F", "S"].map((day, idx) => (
                            // Change key={day} to key={idx} or key={`${day}-${idx}`}
                            <div key={idx} className="text-center">
                              {day}
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                          {buildCalendarDays(visibleNotiMonth).map((dateKey, idx) => {
                            if (!dateKey) return <div key={`blank-${idx}`} className="h-7" />;
                            const day = Number(dateKey.slice(-2));
                            // Show message count badge on each date that has notifications
                            const dayCount = Number(notiDateCounts[dateKey] || 0);
                            const hasBadge = dayCount > 0;

                            const isSelected = selectedNotiDate === dateKey;
                            return (
                              <button
                                key={dateKey}
                                onClick={() => {
                                  setSelectedNotiDate(dateKey);
                                }}
                                className={`h-8 w-full rounded text-[10px] font-bold relative transition-colors
${isSelected
                                    ? "bg-red-600 text-white"
                                    : hasBadge
                                      ? "bg-red-900/40 text-white"
                                      : "text-slate-200 hover:bg-slate-700"
                                  }`}
                              >
                                {day}
                                {/* Date-wise message count badge */}
                                {hasBadge && (
                                  <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white border border-slate-800 text-[9px] font-bold flex items-center justify-center">          {dayCount > 9 ? "9+" : dayCount}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    {/* Messages List */}
                    <div className="p-2 bg-red-50/30 max-h-[300px] overflow-y-auto">
                      {notifications.length > 0 ? (
                        <div className="space-y-2">
                          {notifications.map((note, index) => (
                            <div
                              key={note.id}
                              onClick={() => {
                                navigate("/portal/live-feed-calendar");
                                setShowNotiPanel(false);
                              }}
                              className="bg-white p-3 rounded-xl border border-transparent shadow-sm hover:border-red-400 hover:shadow-md cursor-pointer transition-all"
                            >
                              <p className="text-sm font-medium text-slate-700 leading-relaxed mb-1">
                                {(() => {
                                    let msg = String(note.message || '');
                                    msg = msg.replace(/<[^>]*>?/gm, ''); // Strip all HTML tags
                                    msg = msg.replace(/\|\|\|/g, ' — '); // Replace ||| with a dash
                                    // Remove extra spaces if any
                                    msg = msg.replace(/\s{2,}/g, ' ');
                                    return msg;
                                })()}
                              </p>
                              <div className="flex justify-between items-center">
                                <span className="text-[9px] font-bold text-red-600 uppercase tracking-tighter">
                                  By {note.updated_by || note.created_by || "System"}
                                </span>
                                <span className="text-[8px] text-slate-400">
                                  {parseAsIST(note.created_at).toLocaleTimeString(
                                    [],
                                    { hour: "2-digit", minute: "2-digit" },
                                  )}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-8 text-center">
                          <p className="text-xs text-slate-400 italic font-medium">
                            No announcements for this date
                          </p>
                        </div>
                      )}
                      {/* View Full Calendar Link */}
                      <button
                        onClick={() => {
                          navigate("/portal/live-feed-calendar");
                          setShowNotiPanel(false);
                        }}
                        className="mt-2 w-full p-2 text-[10px] font-black text-red-600 uppercase hover:bg-red-100/50 rounded-lg flex items-center justify-center gap-2 transition-all"
                      >
                        View Full Calendar <Calendar size={12} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
              {/* PROFILE */}
              <div
                id="profile-menu-container"
                className="relative flex items-center gap-3 cursor-pointer group"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowProfileMenu(!showProfileMenu);
                }}
              >
                <div className="text-right hidden md:block">
                  <p className="text-sm font-bold text-slate-900 leading-none group-hover:text-red-600 transition-colors">
                    {user?.name}
                  </p>
                  <p className="text-[10px] text-red-600 font-bold uppercase mt-1 tracking-wider">
                    {user?.role}
                  </p>
                </div>
                <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center overflow-hidden border group-hover:ring-2 ring-red-500/20 transition-all">
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt="p"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={20} className="text-slate-400" />
                  )}
                </div>
                {showProfileMenu && (
                  <div className="absolute top-full right-0 mt-3 w-48 bg-white border border-slate-200 rounded-xl shadow-2xl z-[150] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    <div className="p-2">
                      <button
                        onClick={() => {
                          navigate("/portal/profile");
                          setShowProfileMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-slate-700 font-semibold hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors flex items-center gap-2"
                      >
                        <User size={16} /> My Profile
                      </button>
                      <button
                        onClick={() => {
                          navigate("/portal/live-feed-calendar");
                          setShowProfileMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-slate-700 font-semibold hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors flex items-center gap-2"
                      >
                        <Calendar size={16} /> Events
                      </button>
                      <button
                        onClick={() => {
                          setIsLocked(true);
                          setShowProfileMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-slate-700 font-semibold hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors flex items-center gap-2"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                        Lock screen
                      </button>
                    </div>
                    <div className="border-t border-slate-100 p-2">
                      <button
                        onClick={onLogout}
                        className="w-full text-left px-3 py-2 text-sm text-red-600 font-semibold hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"
                      >
                        <LogOut size={16} /> Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>
          <main className="portal-content flex-1 overflow-y-auto overflow-x-auto p-8 relative">
            {showProfile ? (
              <div className="bg-white w-full rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-8">
                <div className="p-6 border-b flex justify-between items-center bg-slate-50">
                  <h2 className="text-xl font-bold text-slate-800">Edit Profile</h2>
                  <button
                    onClick={() => setShowProfile(false)}
                    className="text-slate-400 hover:text-slate-600 flex items-center gap-1 font-semibold text-sm"
                  >
                    <ChevronLeft size={16} /> Back
                  </button>
                </div>
                <form
                  onSubmit={handleProfileUpdate}
                  className="p-6 space-y-4"
                >
                  {/* Avatar Section */}
                  <div className="flex flex-col items-center gap-4 py-2">
                    <div className="w-24 h-24 rounded-full bg-slate-100 overflow-hidden border-4 border-white shadow-md relative group">
                      {profileData.avatar ? (
                        <img src={profileData.avatar} alt="preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-red-50 text-red-400">
                          <User size={40} />
                        </div>
                      )}
                    </div>
                    <div className="text-center">
                      <label className="text-xs font-bold text-red-600 cursor-pointer hover:underline">
                        Change Photo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => setProfileData((prev) => ({ ...prev, avatar: reader.result }));
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      <p className="text-[10px] text-slate-400 mt-1 uppercase">Max Size: 1MB</p>
                    </div>
                  </div>
                  {/* Basic Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase">Full Name</label>
                      <input type="text" value={profileData.name} onChange={(e) => setProfileData({ ...profileData, name: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 mt-1" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase">Phone Number</label>
                      <input type="tel" value={profileData.phone} onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 mt-1" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase">Email (Permanent)</label>
                      <input type="text" disabled value={user?.email} className="w-full p-2.5 border rounded-lg text-sm bg-slate-100 text-slate-500 cursor-not-allowed mt-1" />
                    </div>
                  </div>
                  <hr className="border-slate-100 max-w-2xl mx-auto my-6" />
                  {/* Security Section */}
                  <div className="space-y-4 max-w-2xl mx-auto">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Security</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase">Current Password</label>
                        <input type="password" placeholder="Required to set new password" value={profileData.oldPassword} onChange={(e) => setProfileData({ ...profileData, oldPassword: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 mt-1" />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase">New Password</label>
                        <input type="password" placeholder="Leave blank to keep current" value={profileData.newPassword} onChange={(e) => setProfileData({ ...profileData, newPassword: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 mt-1" />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-6 max-w-2xl mx-auto">
                    <button type="submit" className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl transition-all shadow-md shadow-red-200">Save Changes</button>
                    <button type="button" onClick={() => setShowProfile(false)} className="px-6 py-2.5 border rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-all">Cancel</button>
                  </div>
                </form>
              </div>
            ) : (
              <Outlet context={{ globalActiveDomain, setGlobalActiveDomain }} key={`${location.pathname}${location.search}-${menuRefreshNonce}`} />
            )}
            <div className="flex justify-end mt-8 pb-4">
              <p className="text-[12px] text-slate-300 font-medium ">
                {isAgent && user?.company_name ? user.company_name : "Bluestone Group of Institutions"} V1.4.0
              </p>
            </div>
          </main>
        </div>
        {/* --- Dynamic Enquiry Modal --- */}
        {showEnquiry && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
              <div className="p-6 border-b flex justify-between items-center bg-slate-50">
                <h2 className="text-xl font-bold text-slate-800">
                  New Lead Entry
                </h2>
                <button
                  onClick={() => setShowEnquiry(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X />
                </button>
              </div>
              <form onSubmit={handleEnquirySubmit} className="p-6 space-y-4">
                {/* Domain Selection - Hidden for Agents */}
                {!isAgent && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase">
                      Target Domain
                    </label>
                    {accessibleEnquiryDomains.length > 1 ? (
                      <select
                        value={enquiryData.domain}
                        onChange={(e) => {
                          setValidationErrors((prev) => ({ ...prev, domain: null })); // Clear error on change
                          setEnquiryData((prev) => ({
                            ...prev,
                            domain: e.target.value,
                            interested_in: "",
                          }));
                        }}
                        className={`w-full p-2.5 border rounded-lg bg-slate-50 text-sm outline-none focus:ring-2 ${validationErrors.domain ? "border-red-500 ring-red-500/20" : "ring-red-500/20"}`}
                      >
                        <option value="">Select Domain</option>
                        {accessibleEnquiryDomains.map((d) => (
                          <option key={d.id} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="w-full p-2.5 border rounded-lg bg-slate-100 text-sm font-bold text-slate-700 border-slate-200">
                        {accessibleEnquiryDomains[0]?.name || "No Domain Access"}
                      </div>
                    )}
                    {validationErrors.domain && (
                      <p className="text-[10px] text-red-500 font-bold uppercase">
                        {validationErrors.domain}
                      </p>
                    )}
                  </div>
                )}
                {/* CATEGORY SELECTION */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase">
                    {enquiryData.domain === 'College Contacts' ? 'Purpose of visit' : 'Category'}
                  </label>
                  <select
                    value={enquiryData.category}
                    onChange={(e) => {
                      setValidationErrors((prev) => ({ ...prev, category: null }));
                      setEnquiryData((prev) => ({
                        ...prev,
                        category: e.target.value,
                        interested_in: "", // reset interest
                      }));
                    }}
                    disabled={!enquiryData.domain}
                    className={`w-full p-2.5 border rounded-lg bg-slate-50 text-sm ${validationErrors.category ? "border-red-500" : ""
                      }`}
                  >
                    <option value="">Select Category</option>
                    {availableCategories.map((cat) => (
                      <option key={cat.id} value={cat.category_name}>
                        {cat.category_name}
                      </option>
                    ))}
                    <option value="Other">Other (Custom)</option>
                  </select>
                  {validationErrors.category && (
                    <p className="text-[10px] text-red-500 font-bold uppercase">
                      {validationErrors.category}
                    </p>
                  )}
                </div>
                {/* INTEREST */}
                {enquiryData.domain !== 'College Contacts' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase">
                    {enquiryData.domain === 'College Contacts' ? 'Purpose of visit' : 'Interested In'}
                  </label>
                  {enquiryData.category === "Other" ? (
                    <input
                      type="text"
                      placeholder="Specify your interest manually..."
                      value={enquiryData.interested_in}
                      onChange={(e) => {
                        setValidationErrors((prev) => ({ ...prev, interested_in: null }));
                        setEnquiryData((prev) => ({ ...prev, interested_in: e.target.value }));
                      }}
                      className={`w-full p-2.5 border rounded-lg bg-slate-50 text-sm outline-none focus:ring-2 ${validationErrors.interested_in ? "border-red-500 ring-red-500/20" : "ring-red-500/20"}`}
                    />
                  ) : (
                    <select
                      value={enquiryData.interested_in}
                      onChange={(e) => {
                        setValidationErrors((prev) => ({
                          ...prev,
                          interested_in: null,
                        }));
                        setEnquiryData((prev) => ({
                          ...prev,
                          interested_in: e.target.value,
                        }));
                      }}
                      disabled={!enquiryData.category}
                      className={`w-full p-2.5 border rounded-lg bg-slate-50 text-sm ${validationErrors.interested_in ? "border-red-500" : ""
                        }`}
                    >
                      <option value="">Select Interest</option>
                      {availableCategories
                        .find((c) => c.category_name === enquiryData.category)
                        ?.values?.map((val) => (
                          <option key={val.id} value={val.sub_value}>
                            {val.sub_value}
                          </option>
                        ))}
                    </select>
                  )}
                  {validationErrors.interested_in && (
                    <p className="text-[10px] text-red-500 font-bold uppercase">
                      {validationErrors.interested_in}
                    </p>
                  )}
                </div>
                )}
                {/* Name and Phone Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex gap-2 w-full">
                    <div className={`space-y-1 ${enquiryData.domain === 'College Contacts' ? 'w-full' : 'w-1/2'}`}>
                      <input
                        type="text"
                        placeholder={enquiryData.domain === 'College Contacts' ? 'Name of the college' : 'First Name'}
                        value={enquiryData.firstName}
                        onChange={(e) => {
                          setValidationErrors((prev) => ({
                            ...prev,
                            firstName: null,
                          }));
                          setEnquiryData({
                            ...enquiryData,
                            firstName: e.target.value,
                          });
                        }}
                        className={`w-full p-2.5 border rounded-lg text-sm bg-gray-50 ${validationErrors.firstName ? "border-red-500" : ""}`}
                      />
                      {validationErrors.firstName && (
                        <p className="text-[10px] text-red-500 font-bold">
                          {validationErrors.firstName}
                        </p>
                      )}
                    </div>
                    {enquiryData.domain !== 'College Contacts' && (
                    <div className="space-y-1 w-1/2">
                      <input
                        type="text"
                        placeholder="Last Name"
                        value={enquiryData.lastName}
                        onChange={(e) => {
                          setValidationErrors((prev) => ({
                            ...prev,
                            lastName: null,
                          }));
                          setEnquiryData({
                            ...enquiryData,
                            lastName: e.target.value,
                          });
                        }}
                        className={`w-full p-2.5 border rounded-lg text-sm bg-gray-50 ${validationErrors.lastName ? "border-red-500" : ""}`}
                      />
                      {validationErrors.lastName && (
                        <p className="text-[10px] text-red-500 font-bold">
                          {validationErrors.lastName}
                        </p>
                      )}
                    </div>
                    )}
                  </div>
                  <div className="flex gap-2 w-full">
                    <div className="space-y-1 w-1/2">
                      <input
                        type="tel"
                        placeholder="Phone Number"
                        value={enquiryData.phone}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val.length <= 20) {
                            setValidationErrors((prev) => ({
                              ...prev,
                              phone: null,
                            }));
                            setEnquiryData({ ...enquiryData, phone: val });
                          }
                        }}
                        className={`w-full p-2.5 border rounded-lg text-sm bg-gray-50 ${validationErrors.phone ? "border-red-500" : ""}`}
                      />
                      {validationErrors.phone && (
                        <p className="text-[10px] text-red-500 font-bold">
                          {validationErrors.phone}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1 w-1/2">
                      <input
                        type="tel"
                        placeholder="Alternate Phone (Optional)"
                        value={enquiryData.alternate_phone}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val.length <= 20) {
                            setEnquiryData({ ...enquiryData, alternate_phone: val });
                          }
                        }}
                        className="w-full p-2.5 border rounded-lg text-sm bg-gray-50"
                      />
                    </div>
                  </div>
                  {/* END Phone Row */}
                </div>

                {enquiryData.domain && enquiryData.domain.toLowerCase().includes('overseas') && (
                  <div className="space-y-1">
                    <input
                      type="text"
                      placeholder="Passport Number (Optional unless Enrolled)"
                      value={enquiryData.passport_number}
                      onChange={(e) => {
                        setEnquiryData({ ...enquiryData, passport_number: e.target.value });
                      }}
                      className="w-full p-2.5 border rounded-lg text-sm bg-gray-50"
                    />
                  </div>
                )}
                {/* Email and Source Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <input
                      type="email"
                      placeholder={enquiryData.domain === 'College Contacts' ? "Mail ID" : "Email Address"}
                      value={enquiryData.email}
                      onChange={(e) => {
                        setValidationErrors((prev) => ({ ...prev, email: null }));
                        setEnquiryData({ ...enquiryData, email: e.target.value });
                      }}
                      className={`w-full p-2.5 border rounded-lg text-sm bg-gray-50 ${validationErrors.email ? "border-red-500" : ""}`}
                    />
                    {validationErrors.email && (
                      <p className="text-[10px] text-red-500 font-bold">
                        {validationErrors.email}
                      </p>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="Source (e.g. Instagram)"
                    value={enquiryData.source}
                    onChange={(e) =>
                      setEnquiryData({ ...enquiryData, source: e.target.value })
                    }
                    className="w-full p-2.5 border rounded-lg text-sm bg-gray-50"
                  />
                </div>
                <textarea
                  placeholder="Specific requirements or remarks..."
                  value={enquiryData.remarks}
                  onChange={(e) =>
                    setEnquiryData({ ...enquiryData, remarks: e.target.value })
                  }
                  className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 resize-none"
                  rows="3"
                />
                {enquiryData.domain === 'College Contacts' && (
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-[10px] font-bold uppercase text-slate-400 mb-2">Persons & Contacts</p>
                    <div className="space-y-2">
                      {enquiryData.college_contacts?.map((contact, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            type="text"
                            value={contact.name}
                            onChange={(e) => {
                              const newC = [...(enquiryData.college_contacts || [])];
                              newC[idx].name = e.target.value;
                              setEnquiryData({ ...enquiryData, college_contacts: newC });
                            }}
                            placeholder="Person Name"
                            className="flex-1 p-2 border rounded-lg text-xs bg-gray-50"
                          />
                          <input
                            type="text"
                            value={contact.phone}
                            onChange={(e) => {
                              const newC = [...(enquiryData.college_contacts || [])];
                              newC[idx].phone = e.target.value;
                              setEnquiryData({ ...enquiryData, college_contacts: newC });
                            }}
                            placeholder="Contact Number"
                            className="flex-1 p-2 border rounded-lg text-xs bg-gray-50"
                          />
                          <button type="button" onClick={() => setEnquiryData({...enquiryData, college_contacts: enquiryData.college_contacts.filter((_, i) => i !== idx)})} className="text-red-500 hover:text-red-600 p-1"><X size={16} /></button>
                        </div>
                      ))}
                    </div>
                    <button type="button" onClick={() => setEnquiryData({...enquiryData, college_contacts: [...(enquiryData.college_contacts || []), { name: '', phone: '' }]})} className="mt-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-lg font-bold transition-all">+ Add Contact</button>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full font-bold py-3 rounded-xl shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2 
    ${isSubmitting
                      ? "bg-slate-400 cursor-not-allowed"
                      : "bg-red-600 hover:bg-red-700 text-white"
                    }`}
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Submit Lead"
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      <ExcelImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        user={user}
        domains={masterData}
        onSuccess={() => {
          if (typeof triggerMenuRefresh === "function") triggerMenuRefresh();
        }}
      />
    </>
  );
};
export default Layout;
