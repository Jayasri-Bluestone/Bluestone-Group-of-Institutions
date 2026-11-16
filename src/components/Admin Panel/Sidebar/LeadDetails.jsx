import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import Cropper from 'react-easy-crop';
import { createPortal } from "react-dom";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { RefreshCcw, ChevronUp, Plus, ChevronDown, MessageSquare, User, PenTool, CreditCard, ChevronRight, Mail, FileText, UploadCloud, CheckCircle2, XCircle, Clock, Eye, Trash2, Download, X, GraduationCap, Award, History, FolderOpen, Send, Paperclip, Layers, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import LoadingScreen from "../Layout/LoadingScreen";
import { formatToLocalDateTime, parseAsIST } from "../../../utils/timeUtils";
import { API_BASE_URL_PORTAL } from "../../../apiConfig";
import { confirmToast } from "../../../utils/toastConfirm";
import Pagination from "../Layout/Pagination";
import Editor from 'react-simple-wysiwyg';
import { getDomainIdLabel } from '../../../utils/domainUtils';
import SourceSelect from '../../common/SourceSelect';

const COMMENT_SUBJECTS = [
  "Application Related Comment",
  "Appointment of Agent Required",
  "CAS Documents Uploaded/CAS Required",
  "Change of Agent Required",
  "Conditional To Unconditional Offer Required",
  "Course Change Required",
  "Defer Required",
  "Degree Copy Uploaded",
  "Document Required",
  "Financial Document Uploaded",
  "Follow up needed",
  "TT Copy Uploaded",
  "Uploaded",
  "Urgent Update Required",
  "Not Interested",
  "Others"
];

const DocPercentageCircle = ({ percentage }) => {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  let colorClass = "stroke-rose-500";
  let borderClass = "border-rose-100";
  let bgClass = "bg-rose-50";
  let textColor = "text-rose-700";

  if (percentage === 100) {
    colorClass = "stroke-emerald-500";
    borderClass = "border-emerald-100";
    bgClass = "bg-emerald-50";
    textColor = "text-emerald-700";
  } else if (percentage >= 50) {
    colorClass = "stroke-amber-500";
    borderClass = "border-amber-100";
    bgClass = "bg-amber-50";
    textColor = "text-amber-700";
  } else if (percentage > 0) {
    colorClass = "stroke-orange-500";
    borderClass = "border-orange-100";
    bgClass = "bg-orange-50";
    textColor = "text-orange-700";
  }

  return (
    <div className={`relative flex items-center justify-center w-10 h-10 rounded-full border-2 ${borderClass} ${bgClass} shadow-sm group transition-all hover:scale-105`}>
      <svg className="w-8 h-8 transform -rotate-90">
        <circle
          cx="16"
          cy="16"
          r={radius}
          stroke="currentColor"
          strokeWidth="3"
          fill="transparent"
          className="text-slate-100"
        />
        <motion.circle
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
          cx="16"
          cy="16"
          r={radius}
          stroke="currentColor"
          strokeWidth="3"
          fill="transparent"
          strokeDasharray={circumference}
          strokeLinecap="round"
          className={`${colorClass}`}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className={`text-[8px] font-black ${textColor}`}>{Math.round(percentage)}%</span>
      </div>
    </div>
  );
};

const LeadDetails = ({ user }) => {
  const getTier = (u) => {
    if (u?.tier) return u.tier;
    const r = u?.role || "";
    if (["Main Admin", "MD", "GM", "Super Admin"].includes(r)) return "SUPER_ADMIN";
    if (["TL", "Coordinator", "Head", "Admin"].includes(r)) return "ADMIN";
    return "STAFF";
  };
  const isAdminTier = getTier(user) === "ADMIN" || getTier(user) === "SUPER_ADMIN";
  const isAgent = user?.user_type === "AGENT" || user?.user_type === "FRANCHISE";
  const { slug, leadId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [lead, setLead] = useState(null);
  const [remarksDraft, setRemarksDraft] = useState("");
  const [franchiseCommentsDraft, setFranchiseCommentsDraft] = useState("");
  const [collegeContactsDraft, setCollegeContactsDraft] = useState([]);
  const [paymentDraft, setPaymentDraft] = useState({
    payment_status: "Unpaid",
    total_fees: 0,
    paid_amount: 0,
    payment_date: "",
    extra_financials: {
      overseas_milestones: {
        registration_fee: { amount: 0, status: "Pending payment", paid: 0, date: "" },
        after_offer: { amount: 0, status: "Pending payment", paid: 0, date: "" },
        before_visa: { amount: 0, status: "Pending payment", paid: 0, date: "" },
      },
      university_fees: {
        tution_fee: { allotted: 0, maintained: 0, status: "Pending payment", paid: 0, date: "" },
        living_cost: { allotted: 0, maintained: 0, status: "Pending payment", paid: 0, date: "" },
        accommodation: { allotted: 0, maintained: 0, status: "Pending payment", paid: 0, date: "" },
      },
    }
  });
  const [profileDraft, setProfileDraft] = useState({});
  const [remarkMessages, setRemarkMessages] = useState([]);
  const [domainStaff, setDomainStaff] = useState([]);
  const [showAddMessage, setShowAddMessage] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [showPaymentHistory, setShowPaymentHistory] = useState(false);
  const [paymentHistoryData, setPaymentHistoryData] = useState([]);
  const [showAllMessages, setShowAllMessages] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [managedEmails, setManagedEmails] = useState([]);
  const [agentEmails, setAgentEmails] = useState([]);

  // Visibility States
  // Visibility States (Accordion Layout)
  const [activeTab, setActiveTab] = useState('profile');
  const [docStats, setDocStats] = useState({ total: 0, uploaded: 0, percentage: 0 });


  const AUTO_REFRESH_MS = 300000; // Updated from 30s to 5m to prevent DB exhaust
  const recipientPrefKey = `remark_default_recipients_${user?.id || "guest"}`;

  const canEditPayments = isAdminTier || getTier(user) === "STAFF";
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [attachUploadProgress, setAttachUploadProgress] = useState(null); // null = idle, 0-100 = loading
  const [sendUploadProgress, setSendUploadProgress] = useState(null); // Upload progress during send
  const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);
  const [activeSubjectIndex, setActiveSubjectIndex] = useState(-1);
  const subjectRefs = useRef([]);

  useEffect(() => {
    if (showSubjectDropdown && activeSubjectIndex >= 0 && subjectRefs.current[activeSubjectIndex]) {
      subjectRefs.current[activeSubjectIndex].scrollIntoView({ block: 'nearest' });
    }
  }, [activeSubjectIndex, showSubjectDropdown]);
  const [isCustomSubject, setIsCustomSubject] = useState(false);
  const [messageDraft, setMessageDraft] = useState({
    ref_id: "",
    subject: "",
    description: "",
    attachmentType: "",
    includeCandidateBCC: false,
    recipientUserIds: [],
    systemRecipientIds: [],
    agentRecipientIds: [],
    primarySystemEmailId: "",
    customToEmails: [],
    customToEmailInput: "",
    customCcEmails: [],
    customCcEmailInput: ""
  });

  const fetchRemarkMessages = async () => {
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/remark-messages`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!res.ok) {
        setRemarkMessages([]);
        return;
      }
      const json = await res.json();
      const sortedData = Array.isArray(json) ? json.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)) : [];
      setRemarkMessages(sortedData);
    } catch {
      setRemarkMessages([]);
    }
  };

  const fetchManagedEmails = async (company) => {
    try {
      // 1. Fetch Master System Emails
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/master/system-emails`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (res.ok) {
        const json = await res.json();
        setManagedEmails(Array.isArray(json) ? json.filter(e => Number(e.is_active) === 1) : []);
      }

      // 2. Fetch Agent Specific Emails
      if (company && !['-', 'Bluestone', 'BGOI', 'Bluestone Group of Institutions'].includes(company)) {
        const agentRes = await fetch(`${API_BASE_URL_PORTAL}/api/agent-mail?company_name=${encodeURIComponent(company)}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (agentRes.ok) {
          const agentJson = await agentRes.json();
          setAgentEmails(Array.isArray(agentJson) ? agentJson : []);
        }
      }
    } catch {
      setManagedEmails([]);
      setAgentEmails([]);
    }
  };

  const fetchDomainStaff = async () => {
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/domain-staff`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!res.ok) {
        setDomainStaff([]);
        return;
      }
      const json = await res.json();
      setDomainStaff(Array.isArray(json) ? json : []);
    } catch {
      setDomainStaff([]);
    }
  };

  const fetchLead = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });

      if (!res.ok) {
        toast.error("Unable to load lead details");
        setLead(null);
        return;
      }

      const json = await res.json();
      setLead(json);

      await Promise.all([
        fetchRemarkMessages(),
        fetchDomainStaff(),
        fetchManagedEmails(json.company_name)
      ]);

      setLead(json);

      setProfileDraft({
        passport_no: "",
        intake: "",
        email: "",
        source: "",
        student_name: "",
        last_name: "",
        remarks: "",
        university_student_id: "",
        university_name: "",
        course_name: "",
      });

      setRemarksDraft(json.remarks || "");
      setFranchiseCommentsDraft(json.franchise_comments || "");

      let parsedContacts = [];
      if (json.college_contacts) {
        try {
          parsedContacts = typeof json.college_contacts === 'string' ? JSON.parse(json.college_contacts) : json.college_contacts;
        } catch (e) { }
      }
      setCollegeContactsDraft(Array.isArray(parsedContacts) ? parsedContacts : []);

      const refundStatuses = ['Partial refund', 'Fully refund', 'No refund', 'Refund pending'];
      const isDropped = json.status === "Dropped";
      let initialPayStatus = json.payment_status || (isDropped ? "Refund pending" : "Pending payment");

      // If dropped but current status matches active categories, default to Refund pending
      if (isDropped && !refundStatuses.includes(initialPayStatus)) {
        initialPayStatus = "Refund pending";
      }

      let extraFin = null;
      if (json.extra_financials) {
        try {
          extraFin = typeof json.extra_financials === 'string'
            ? JSON.parse(json.extra_financials)
            : json.extra_financials;
        } catch (e) {
          console.error("Error parsing extra_financials:", e);
        }
      }

      const finalExtra = {
        overseas_milestones: {
          registration_fee: {
            amount: Number(extraFin?.overseas_milestones?.registration_fee?.amount ?? 0),
            status: extraFin?.overseas_milestones?.registration_fee?.status ?? "Pending payment",
            paid: Number(extraFin?.overseas_milestones?.registration_fee?.paid ?? 0)
          },
          after_offer: {
            amount: Number(extraFin?.overseas_milestones?.after_offer?.amount ?? 0),
            status: extraFin?.overseas_milestones?.after_offer?.status ?? "Pending payment",
            paid: Number(extraFin?.overseas_milestones?.after_offer?.paid ?? 0)
          },
          before_visa: {
            amount: Number(extraFin?.overseas_milestones?.before_visa?.amount ?? 0),
            status: extraFin?.overseas_milestones?.before_visa?.status ?? "Pending payment",
            paid: Number(extraFin?.overseas_milestones?.before_visa?.paid ?? 0)
          },
        },
        university_fees: {
          tution_fee: {
            allotted: Number(extraFin?.university_fees?.tution_fee?.allotted ?? 0),
            maintained: Number(extraFin?.university_fees?.tution_fee?.maintained ?? 0),
            status: extraFin?.university_fees?.tution_fee?.status ?? "Pending payment",
            paid: Number(extraFin?.university_fees?.tution_fee?.paid ?? 0)
          },
          living_cost: {
            allotted: Number(extraFin?.university_fees?.living_cost?.allotted ?? 0),
            maintained: Number(extraFin?.university_fees?.living_cost?.maintained ?? 0),
            status: extraFin?.university_fees?.living_cost?.status ?? "Pending payment",
            paid: Number(extraFin?.university_fees?.living_cost?.paid ?? 0)
          },
          accommodation: {
            allotted: Number(extraFin?.university_fees?.accommodation?.allotted ?? 0),
            maintained: Number(extraFin?.university_fees?.accommodation?.maintained ?? 0),
            status: extraFin?.university_fees?.accommodation?.status ?? "Pending payment",
            paid: Number(extraFin?.university_fees?.accommodation?.paid ?? 0),
            date: extraFin?.university_fees?.accommodation?.date ?? ""
          },
        }
      };

      // Ensure dynamic fees are preserved
      if (extraFin?.overseas_milestones) {
        Object.keys(extraFin.overseas_milestones).forEach(k => {
          if (!["registration_fee", "after_offer", "before_visa"].includes(k)) {
            finalExtra.overseas_milestones[k] = extraFin.overseas_milestones[k];
          }
        });
      }
      if (extraFin?.university_fees) {
        Object.keys(extraFin.university_fees).forEach(k => {
          if (!["tution_fee", "living_cost", "accommodation"].includes(k)) {
            finalExtra.university_fees[k] = extraFin.university_fees[k];
          }
        });
      }

      setPaymentDraft({
        payment_status: initialPayStatus,
        total_fees: json.total_fees || 0,
        paid_amount: json.paid_amount || 0,
        payment_date: extraFin?.payment_date || "",
        extra_financials: finalExtra
      });

      // ✅ AUTO SET REF ID = CANDIDATE ID
      setMessageDraft((prev) => ({
        ...prev,
        ref_id: String(json.lead_code || json.id)
      }));

    } catch {
      toast.error("Unable to load lead details");
      setLead(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId]);

  useEffect(() => {
    const timer = setInterval(() => {
      fetchRemarkMessages();
      fetchDomainStaff();
    }, AUTO_REFRESH_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId]);

  const saveRemarks = async () => {
    if (!(await confirmToast("Save lead remarks?", "Save"))) return;
    const tid = toast.loading("Saving remark...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/remarks`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ leadId: Number(leadId), remarks: remarksDraft }),
      });
      if (!res.ok) throw new Error();
      toast.success("Remark saved", { id: tid, duration: 3000 });
      setLead((prev) => (prev ? { ...prev, remarks: remarksDraft } : prev));
    } catch {
      toast.error("Save failed", { id: tid, duration: 4000 });
    }
  };

  const saveFranchiseComments = async () => {
    if (!(await confirmToast("Save franchise comments?", "Save"))) return;
    const tid = toast.loading("Saving comments...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/franchise-comments`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ leadId: Number(leadId), franchise_comments: franchiseCommentsDraft }),
      });
      if (!res.ok) throw new Error();
      toast.success("Comments saved", { id: tid, duration: 3000 });
      setLead((prev) => (prev ? { ...prev, franchise_comments: franchiseCommentsDraft } : prev));
    } catch {
      toast.error("Save failed", { id: tid, duration: 4000 });
    }
  };

  const saveCollegeContacts = async () => {
    if (!(await confirmToast("Save college contacts?", "Save"))) return;
    const tid = toast.loading("Saving contacts...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ college_contacts: collegeContactsDraft }),
      });
      if (!res.ok) throw new Error();
      toast.success("Contacts saved", { id: tid, duration: 3000 });
      setLead((prev) => (prev ? { ...prev, college_contacts: collegeContactsDraft } : prev));
    } catch {
      toast.error("Save failed", { id: tid, duration: 4000 });
    }
  };

  const saveProfileDetails = async () => {
    if (!(await confirmToast("Save additional details?", "Save"))) return;
    const tid = toast.loading("Saving details...");
    
    // Create payload containing only keys that have values in draft
    const payload = {};
    for (const key of Object.keys(profileDraft)) {
        if (profileDraft[key] && String(profileDraft[key]).trim() !== "") {
            payload[key] = profileDraft[key];
        }
    }

    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.msg || errorData.message || "Save failed");
      }
      toast.success("Details saved successfully", { id: tid, duration: 3000 });
      fetchLead(); // Reload data
    } catch (err) {
      toast.error(err.message || "Failed to save details", { id: tid, duration: 4000 });
    }
  };


  const viewPaymentHistory = async () => {
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/payment-history`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (res.ok) {
        const json = await res.json();
        setPaymentHistoryData(json.data || []);
        setShowPaymentHistory(true);
      } else {
        toast.error("Failed to load payment history");
      }
    } catch {
      toast.error("Error fetching payment history");
    }
  };

  const handleMilestoneChange = (fieldKey, property, value) => {
    setPaymentDraft(prev => {
      const extra = { ...prev.extra_financials };
      const milestone = { ...extra.overseas_milestones[fieldKey] };

      if (property === 'amount' || property === 'paid') {
        milestone[property] = Number(value) || 0;
      } else {
        milestone[property] = value;
      }

      extra.overseas_milestones[fieldKey] = milestone;
      return {
        ...prev,
        extra_financials: extra
      };
    });
  };

  const handleUniversityFeeChange = (feeKey, fieldKey, value) => {
    setPaymentDraft(prev => {
      const extra = { ...prev.extra_financials };
      const fee = { ...extra.university_fees[feeKey] };

      if (fieldKey === 'allotted' || fieldKey === 'maintained' || fieldKey === 'paid') {
        fee[fieldKey] = Number(value) || 0;
      } else {
        fee[fieldKey] = value;
      }

      extra.university_fees[feeKey] = fee;
      return {
        ...prev,
        extra_financials: extra
      };
    });
  };

  const handleAddDynamicMilestone = () => {
    const key = `other_ms_${Date.now()}`;
    setPaymentDraft(prev => {
      const extra = { ...prev.extra_financials };
      if (!extra.overseas_milestones) extra.overseas_milestones = {};
      extra.overseas_milestones[key] = { label: "Custom Fee", amount: 0, status: "Pending payment", paid: 0, date: "" };
      return { ...prev, extra_financials: extra };
    });
  };

  const handleRemoveMilestone = (key) => {
    setPaymentDraft(prev => {
      const extra = { ...prev.extra_financials };
      const milestones = { ...extra.overseas_milestones };
      delete milestones[key];
      extra.overseas_milestones = milestones;
      return { ...prev, extra_financials: extra };
    });
  };

  const handleAddDynamicUniversityFee = () => {
    const key = `other_uni_${Date.now()}`;
    setPaymentDraft(prev => {
      const extra = { ...prev.extra_financials };
      if (!extra.university_fees) extra.university_fees = {};
      extra.university_fees[key] = { label: "Custom Fee", allotted: 0, maintained: 0, status: "Pending payment", paid: 0, date: "" };
      return { ...prev, extra_financials: extra };
    });
  };

  const handleRemoveUniversityFee = (key) => {
    setPaymentDraft(prev => {
      const extra = { ...prev.extra_financials };
      const fees = { ...extra.university_fees };
      delete fees[key];
      extra.university_fees = fees;
      return { ...prev, extra_financials: extra };
    });
  };

  const savePayment = async () => {
    if (!(await confirmToast("Save payment updates?", "Save"))) return;
    const tid = toast.loading("Saving payment details...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/payment`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(paymentDraft),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.msg || err.error || "Save failed");
      }
      toast.success("Payment details updated", { id: tid, duration: 3000 });

      const refundStatuses = ['Partial refund', 'Fully refund', 'No refund', 'Refund pending'];
      const nextStatus = (paymentDraft.payment_status !== 'Pending payment' && !refundStatuses.includes(paymentDraft.payment_status))
        ? 'Enrolled'
        : lead.status;

      setLead((prev) => (prev ? { ...prev, ...paymentDraft, status: nextStatus } : prev));
    } catch (err) {
      toast.error(err.message || "Save failed", { id: tid, duration: 4000 });
    }
  };

  const openHistory = async (messageId) => {

    try {

      const res = await fetch(
        `${API_BASE_URL_PORTAL}/api/leads/remark-history/${messageId}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (!res.ok) {
        throw new Error("History not found");
      }

      const json = await res.json();

      setHistoryData(json);
      setShowHistory(true);

    } catch (err) {
      console.error(err);
      toast.error("Failed to load history");
    }

  };


  const toggleRecipient = (staffId) => {
    const idNum = Number(staffId);
    setMessageDraft((prev) => {
      const exists = prev.recipientUserIds.includes(idNum);
      const nextIds = exists
        ? prev.recipientUserIds.filter((id) => id !== idNum)
        : [...prev.recipientUserIds, idNum];

      // Persist default ON/OFF recipient switches for future candidates.
      try {
        localStorage.setItem(recipientPrefKey, JSON.stringify(nextIds));
      } catch {
        // ignore storage errors
      }

      return {
        ...prev,
        recipientUserIds: nextIds,
      };
    });
  };

  const toggleSystemRecipient = (id) => {
    const idNum = Number(id);
    setMessageDraft((prev) => {
      const exists = (prev.systemRecipientIds || []).includes(idNum);
      return {
        ...prev,
        systemRecipientIds: exists
          ? prev.systemRecipientIds.filter((i) => i !== idNum)
          : [...(prev.systemRecipientIds || []), idNum],
      };
    });
  };

  const toggleAgentRecipient = (id) => {
    const idNum = Number(id);
    setMessageDraft((prev) => {
      const exists = (prev.agentRecipientIds || []).includes(idNum);
      return {
        ...prev,
        agentRecipientIds: exists
          ? prev.agentRecipientIds.filter((i) => i !== idNum)
          : [...(prev.agentRecipientIds || []), idNum],
      };
    });
  };

  const saveAndSendMessage = async (sendMail = true) => {
    if (
      !String(messageDraft.ref_id).trim() ||
      !messageDraft.subject.trim() ||
      !messageDraft.description.trim()
    ) {
      toast.error("Ref ID, Subject and Description are required");
      return;
    }
    if (isSendingMessage) return;

    setIsSendingMessage(true);
    const label = sendMail ? "Save and Send" : "Save Only";
    if (!(await confirmToast(`${label} this message?`))) {
      setIsSendingMessage(false);
      return;
    }
    const tid = toast.loading(sendMail ? "Saving and sending..." : "Saving message...");

    try {
      const isEditing = Boolean(editingMessageId);
      const endpoint = isEditing
        ? `${API_BASE_URL_PORTAL}/api/leads/${leadId}/remark-messages/${editingMessageId}`
        : `${API_BASE_URL_PORTAL}/api/leads/${leadId}/remark-messages/send`;

      const payload = {
        ref_id: lead.id,
        subject: messageDraft.subject,
        description: messageDraft.description,
        recipientUserIds: messageDraft.recipientUserIds,
        systemRecipientIds: messageDraft.systemRecipientIds,
        agentRecipientIds: messageDraft.agentRecipientIds,
        primaryRecipientId: messageDraft.primarySystemEmailId,
        includeCandidateBCC: messageDraft.includeCandidateBCC,
        attachment_base64: messageDraft.attachment,
        attachment_name: messageDraft.attachmentName,
        attachment_type: messageDraft.attachmentType,
        customToEmails: messageDraft.customToEmails,
        send_mail: sendMail
      };

      const res = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(isEditing ? "PUT" : "POST", endpoint, true);
        xhr.setRequestHeader("Content-Type", "application/json");
        xhr.setRequestHeader("Authorization", `Bearer ${localStorage.getItem("token")}`);

        if (messageDraft.attachment) {
          setSendUploadProgress(0);
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              const percentComplete = Math.round((event.loaded / event.total) * 100);
              setSendUploadProgress(Math.min(percentComplete, 99));
            }
          };
        }

        xhr.onload = () => {
          setSendUploadProgress(100);
          setTimeout(() => {
            setSendUploadProgress(null);
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve({ ok: true });
            } else {
              try {
                const errData = JSON.parse(xhr.responseText);
                resolve({ ok: false, data: errData });
              } catch (e) {
                resolve({ ok: false, data: {} });
              }
            }
          }, 500);
        };

        xhr.onerror = () => {
          setSendUploadProgress(null);
          resolve({ ok: false, data: { msg: "Network Error" } });
        };

        xhr.send(JSON.stringify(payload));
      });

      if (!res.ok) {
        toast.error(res.data?.msg || res.data?.error || "Save/Send failed", { id: tid, duration: 4000 });
        return;
      }

      toast.success(sendMail ? "Message sent successfully" : "Message saved successfully", { id: tid, duration: 3000 });

      // reset form
      setMessageDraft({
        ref_id: String(lead.lead_code || lead.id),
        subject: "",
        description: "",
        recipientUserIds: messageDraft.recipientUserIds,
        systemRecipientIds: [],
        agentRecipientIds: [],
        primarySystemEmailId: "",
        includeCandidateBCC: true,
        attachment: null,
        attachmentName: "",
        attachmentType: "",
        customToEmails: [],
        customToEmailInput: "",
        customCcEmails: [],
        customCcEmailInput: ""
      });

      setShowAddMessage(false);
      setEditingMessageId(null);
      await fetchRemarkMessages();
    } catch (err) {
      console.error(err);
      toast.error("Process failed", { id: tid, duration: 4000 });
    } finally {
      setIsSendingMessage(false);
    }
  };

  const startEditMessage = (message) => {
    let storedIds = [];
    try {
      const raw = localStorage.getItem(recipientPrefKey);
      const parsed = JSON.parse(raw || "[]");
      storedIds = Array.isArray(parsed)
        ? parsed.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0)
        : [];
    } catch {
      storedIds = [];
    }

    // Default active user if not already in stored list
    if (user?.id && !storedIds.includes(Number(user.id))) {
      storedIds.push(Number(user.id));
    }

    // Apply only users available in current lead domain staff list.
    const allowed = new Set(domainStaff.map((s) => Number(s.id)));
    const applicableIds = storedIds.filter((id) => allowed.has(id));

    setMessageDraft({
      ref_id: lead.lead_code || lead.id || "",
      subject: message.subject || "",
      description: message.description || "",
      recipientUserIds: applicableIds,
      systemRecipientIds: [],
      primarySystemEmailId: "",
      attachment: message.attachment_base64 || null,
      attachmentName: message.attachment_name || "",
      attachmentType: message.attachment_type || "",
      customToEmails: [],
      customToEmailInput: "",
      customCcEmails: [],
      customCcEmailInput: ""
    });
    setEditingMessageId(message.id);
    setShowAddMessage(true);
  };

  useEffect(() => {
    if (editingMessageId) return;

    let storedIds = [];
    try {
      const raw = localStorage.getItem(recipientPrefKey);
      const parsed = JSON.parse(raw || "[]");
      storedIds = Array.isArray(parsed)
        ? parsed.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0)
        : [];
    } catch {
      storedIds = [];
    }

    // Default active user if not already in stored list
    if (user?.id && !storedIds.includes(Number(user.id))) {
      storedIds.push(Number(user.id));
    }

    // Apply only users available in current lead domain staff list.
    const allowed = new Set(domainStaff.map((s) => Number(s.id)));
    const applicableIds = storedIds.filter((id) => allowed.has(id));

    setMessageDraft((prev) => ({ ...prev, recipientUserIds: applicableIds }));
  }, [domainStaff, editingMessageId, recipientPrefKey, user?.id]);

  const deleteMessage = async (messageId) => {
    if (!(await confirmToast("Are you sure you want to delete this message?"))) {
      return;
    }
    const tid = toast.loading("Deleting message...");
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/remark-messages/${messageId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.msg || json.error || "Delete failed");
      toast.success("Message deleted", { id: tid, duration: 3000 });
      if (editingMessageId === messageId) {
        setEditingMessageId(null);
        setShowAddMessage(false);
      }
      await fetchRemarkMessages();
    } catch (err) {
      toast.error(err.message || "Delete failed", { id: tid, duration: 4000 });
    }
  };

  if (loading) return <LoadingScreen message="Loading lead details..." fullPage={false} />;

  if (!lead) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
        Lead not found.
      </div>
    );
  }

  const visibleMessages = showAllMessages
    ? remarkMessages
    : remarkMessages.slice(0, 3);

  return (
    <div className="space-y-4 pb-20">
      {/* 1. Header (Static) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between shadow-sm">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Lead Information</h2>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 uppercase tracking-wider">
              {lead.lead_code || `#${lead.id}`}
            </span>
            <span className="text-sm font-semibold text-slate-400">•</span>
            <span className="text-sm font-semibold text-slate-600">{lead.student_name}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">

          <button
            onClick={() => {
              if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate(`/portal/domain/${slug}`);
              }
            }}
            className="px-5 py-2.5 text-xs font-bold rounded-xl bg-white text-slate-700 hover:bg-slate-50 transition-all border border-slate-200 shadow-sm flex items-center gap-2"
          >
            <ChevronRight size={14} className="rotate-180" />
            Back To Domain
          </button>
        </div>
      </div>


      {/* 2. Tabs Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-wrap border-b-2 border-b-slate-100 mb-6">
        {[
          { id: 'profile', label: 'Candidate Profile', icon: User },
          { id: 'documents', label: 'Documents', icon: FolderOpen },
          { id: 'message', label: 'Comments', icon: MessageSquare },
          { id: 'payments', label: 'Enrollment & Financial Details', icon: CreditCard }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-4 text-xs font-bold uppercase tracking-widest transition-all ${isActive ? 'text-blue-600 bg-blue-50/50 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}
            >
              <Icon size={16} strokeWidth={isActive ? 2.5 : 2} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* 3. Tab Content Area */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[500px]">


        {/* Section: Message Log */}
        <div className="overflow-hidden">
          <AnimatePresence>
            {activeTab === 'message' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.04, 0.62, 0.23, 0.98] }}
                className="overflow-hidden"
              >
                <div className="p-6 pt-0 space-y-6">
                  <div className="flex items-center justify-between border-t border-slate-50 pt-5">
                    <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Communication History</p>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setShowAddMessage(true)}
                        className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-all shadow-sm flex items-center gap-2"
                      >
                        <Mail size={14} />
                        Compose Mail
                      </button>
                      <button
                        onClick={() => {
                          fetchRemarkMessages();
                          fetchDomainStaff();
                        }}
                        className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                        title="Refresh Table"
                      >
                        <RefreshCcw size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50">
                        <tr className="text-[10px] uppercase text-slate-500 font-black">
                          <th className="p-3">Ref ID</th>
                          <th className="p-3">Subject</th>
                          <th className="p-3">Description</th>
                          <th className="p-3">Attachment</th>
                          <th className="p-3">Created</th>
                          <th className="p-3">Mail</th>
                        </tr>
                      </thead>
                      <tbody>
                        {remarkMessages.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-slate-400 font-bold uppercase tracking-widest">No messages logged yet</td>
                          </tr>
                        ) : (
                          visibleMessages.map((m) => (
                            <tr key={m.id} className="border-t border-slate-100 align-top hover:bg-slate-50/50 transition-colors">
                              <td className="p-3 font-bold text-slate-700">{lead.lead_code || m.ref_id || lead.id}</td>
                              <td className="p-3 font-semibold text-slate-700 whitespace-normal break-words">{m.subject}</td>
                              <td className="p-3 text-slate-600 whitespace-pre-wrap leading-relaxed">
                                {/<\/?[a-z][\s\S]*>/i.test(m.description) ? (
                                  <div dangerouslySetInnerHTML={{ __html: m.description }} className="[&_*]:!text-slate-700 [&_*]:!bg-transparent [&_a]:!text-blue-600 [&_a]:!underline" />
                                ) : (
                                  m.description
                                )}
                              </td>
                              <td className="p-3">
                                {m.attachment_base64 ? (
                                  m.attachment_type?.startsWith("image") ? (
                                    <img
                                      src={m.attachment_base64}
                                      alt={m.attachment_name}
                                      className="w-16 h-16 object-cover rounded-lg border border-slate-200 cursor-pointer hover:scale-105 transition-transform"
                                      onClick={() => window.open(m.attachment_base64, "_blank")}
                                    />
                                  ) : m.attachment_type === "application/pdf" ? (
                                    <a href={m.attachment_base64} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-red-600 font-black text-[10px] bg-red-50 px-2 py-1 rounded">
                                      📄 VIEW PDF
                                    </a>
                                  ) : (
                                    <a href={m.attachment_base64} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline text-[10px] font-black">
                                      DOWNLOAD
                                    </a>
                                  )
                                ) : <span className="text-slate-300 font-bold">-</span>}
                              </td>
                              <td className="p-3 text-slate-500 font-medium">
                                {formatToLocalDateTime(m.created_at)}
                              </td>
                              <td className="p-3">
                                <span className={`px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-tighter ${m.sent_status === "SENT" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                                  {m.sent_status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {remarkMessages.length > 3 && (
                    <div className="flex justify-center border-t border-slate-100 pt-3">
                      <button
                        onClick={() => setShowAllMessages(!showAllMessages)}
                        className="px-6 py-1.5 text-[10px] font-black rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all uppercase tracking-widest"
                      >
                        {showAllMessages ? "Show Less" : `View All Activity (${remarkMessages.length})`}
                      </button>
                    </div>
                  )}

                  {showAddMessage && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
                      <div className="bg-white rounded-lg shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200 flex flex-col w-[800px] max-w-full max-h-[95vh] relative">

                        {/* Header (Orange style from image) */}
                        <div className="bg-[#ffedd5] p-3.5 border-b border-orange-200 flex justify-between items-center shrink-0">
                          <h4 className="font-bold text-slate-800 text-lg">
                            {editingMessageId ? "Edit Comment" : "Add Comment"}
                          </h4>
                          <button
                            onClick={() => setShowAddMessage(false)}
                            className="text-slate-500 hover:text-rose-500 hover:bg-white/50 p-1 rounded transition-colors"
                          >
                            <X size={20} />
                          </button>
                        </div>

                        {/* Form Fields */}
                        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4 font-semibold relative bg-slate-50">
                          {/* Domain ID Row */}
                          <div className="flex items-center gap-4 bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
                            <div className="bg-[#eef2ff] text-blue-600 font-bold px-4 py-1.5 rounded-md text-sm min-w-[120px] text-center border border-blue-100">{getDomainIdLabel(slug)}</div>
                            <div className="text-sm font-bold text-slate-700">{messageDraft.ref_id || `${getDomainIdLabel(slug).replace(' ID', '')}-${String(lead?.id || '').padStart(4, '0')}`} {lead?.student_name ? `(${lead.student_name})` : ''}</div>
                          </div>

                          {/* To Row */}
                          <div className="flex items-center gap-2 bg-white px-2.5 py-2 rounded-lg border border-slate-200 shadow-sm min-h-[42px]">
                            <div className="bg-[#eef2ff] text-blue-600 font-bold px-3 py-1 rounded text-xs border border-blue-100 min-w-[50px] text-center shrink-0">To</div>
                            <div className="flex flex-wrap gap-1.5 items-center flex-1">
                              {['bluestoneocs.com', 'info@bluestoneocs.com', 'bluestonecoimbatore@gmail.com'].map(email => (
                                <span key={email} className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-1 rounded border border-slate-200 shrink-0">
                                  {email}
                                </span>
                              ))}
                              {(messageDraft.customToEmails || []).map((email, idx) => (
                                <span key={idx} className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-1 rounded border border-blue-200 flex items-center gap-1 shrink-0">
                                  {email}
                                  <button type="button" onClick={() => setMessageDraft(prev => ({ ...prev, customToEmails: prev.customToEmails.filter(e => e !== email) }))} className="text-blue-400 hover:text-blue-600"><X size={10} strokeWidth={3} /></button>
                                </span>
                              ))}
                              <input
                                type="email"
                                value={messageDraft.customToEmailInput}
                                onChange={(e) => setMessageDraft(prev => ({ ...prev, customToEmailInput: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ',') {
                                    e.preventDefault();
                                    const val = messageDraft.customToEmailInput.trim().replace(',', '');
                                    if (val && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) && !(messageDraft.customToEmails || []).includes(val)) {
                                      setMessageDraft(prev => ({ ...prev, customToEmails: [...(prev.customToEmails || []), val], customToEmailInput: "" }));
                                    } else if (!val) setMessageDraft(prev => ({ ...prev, customToEmailInput: "" }));
                                  }
                                }}
                                className="flex-1 min-w-[140px] text-[11px] font-bold text-slate-800 bg-transparent outline-none placeholder:text-slate-400"
                                placeholder="Add more (press Enter)..."
                              />
                            </div>
                          </div>

                          {/* CC / BCC Row */}
                          {!isAgent && (
                            <div className="flex items-center gap-2 bg-white px-2.5 py-2 rounded-lg border border-slate-200 shadow-sm mt-2 min-h-[42px]">
                              <div className="bg-[#f8fafc] text-slate-500 font-bold px-3 py-1 rounded text-xs border border-slate-200 min-w-[50px] text-center shrink-0">CC</div>
                              <div className="flex flex-wrap gap-1.5 items-center flex-1">
                                {lead?.assigned_to && domainStaff.find(s => String(s.id) === String(lead.assigned_to))?.email && (
                                  <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-1 rounded border border-slate-200 shrink-0" title="Assigned Staff">
                                    {domainStaff.find(s => String(s.id) === String(lead.assigned_to))?.email}
                                  </span>
                                )}
                                {(messageDraft.customCcEmails || []).map((email, idx) => (
                                  <span key={idx} className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-1 rounded border border-slate-200 flex items-center gap-1 shrink-0">
                                    {email}
                                    <button type="button" onClick={() => setMessageDraft(prev => ({ ...prev, customCcEmails: prev.customCcEmails.filter(e => e !== email) }))} className="text-slate-400 hover:text-rose-500"><X size={10} strokeWidth={3} /></button>
                                  </span>
                                ))}
                                <input
                                  type="email"
                                  value={messageDraft.customCcEmailInput}
                                  onChange={(e) => setMessageDraft(prev => ({ ...prev, customCcEmailInput: e.target.value }))}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ',') {
                                      e.preventDefault();
                                      const val = messageDraft.customCcEmailInput.trim().replace(',', '');
                                      if (val && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) && !(messageDraft.customCcEmails || []).includes(val)) {
                                        setMessageDraft(prev => ({ ...prev, customCcEmails: [...(messageDraft.customCcEmails || []), val], customCcEmailInput: "" }));
                                      } else if (!val) setMessageDraft(prev => ({ ...prev, customCcEmailInput: "" }));
                                    }
                                  }}
                                  className="flex-1 min-w-[140px] text-[11px] font-bold text-slate-800 bg-transparent outline-none placeholder:text-slate-400"
                                  placeholder="Type CC email & press Enter..."
                                />
                              </div>
                              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-500 cursor-pointer bg-slate-50 px-2 py-1.5 rounded border border-slate-200 hover:bg-slate-100 transition-colors shrink-0">
                                <input
                                  type="checkbox"
                                  checked={messageDraft.includeCandidateBCC}
                                  onChange={e => setMessageDraft(prev => ({ ...prev, includeCandidateBCC: e.target.checked }))}
                                  className="accent-blue-600 w-3 h-3 cursor-pointer"
                                />
                                BCC Candidate
                              </label>
                            </div>
                          )}

                          {/* Subject */}
                          <div className="relative mt-2 bg-white rounded-lg shadow-sm">
                            <label className="text-[10px] text-blue-500 font-bold absolute -top-2 left-3 bg-white px-1 uppercase tracking-wider z-10">Comment Subject*</label>
                            <div className="relative">
                              <input
                                value={isCustomSubject ? 'Others' : messageDraft.subject}
                                onChange={(e) => { if (!isCustomSubject) { setMessageDraft((prev) => ({ ...prev, subject: e.target.value })); setShowSubjectDropdown(true); setActiveSubjectIndex(-1); } }}
                                onFocus={() => { setShowSubjectDropdown(true); setActiveSubjectIndex(-1); }}
                                onClick={() => { setShowSubjectDropdown(true); setActiveSubjectIndex(-1); }}
                                onKeyDown={(e) => {
                                  if (!showSubjectDropdown) {
                                    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') setShowSubjectDropdown(true);
                                    return;
                                  }
                                  const filteredSubjects = COMMENT_SUBJECTS.includes(isCustomSubject ? '' : messageDraft.subject || '')
                                    ? COMMENT_SUBJECTS
                                    : COMMENT_SUBJECTS.filter(s => s.toLowerCase().includes((isCustomSubject ? '' : messageDraft.subject || '').toLowerCase()));
                                    
                                  if (e.key === 'ArrowDown') {
                                    e.preventDefault();
                                    setActiveSubjectIndex(prev => prev < filteredSubjects.length - 1 ? prev + 1 : prev);
                                  } else if (e.key === 'ArrowUp') {
                                    e.preventDefault();
                                    setActiveSubjectIndex(prev => prev > 0 ? prev - 1 : prev);
                                  } else if (e.key === 'Enter') {
                                    e.preventDefault();
                                    if (activeSubjectIndex >= 0 && activeSubjectIndex < filteredSubjects.length) {
                                      const subject = filteredSubjects[activeSubjectIndex];
                                      if (subject === 'Others') {
                                        setIsCustomSubject(true);
                                        setMessageDraft((prev) => ({ ...prev, subject: '' }));
                                      } else {
                                        setIsCustomSubject(false);
                                        setMessageDraft((prev) => ({ ...prev, subject }));
                                      }
                                      setShowSubjectDropdown(false);
                                    }
                                  }
                                }}
                                onBlur={() => setTimeout(() => setShowSubjectDropdown(false), 150)}
                                readOnly={isCustomSubject}
                                className={`w-full border border-slate-300 rounded-lg text-sm p-3 pr-10 outline-none focus:border-blue-500 transition-colors bg-transparent ${isCustomSubject ? 'text-slate-400 cursor-pointer' : ''}`}
                                placeholder="Find name..."
                              />
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setShowSubjectDropdown(!showSubjectDropdown);
                                }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                              </button>
                            </div>
                            {showSubjectDropdown && (
                              <div className="absolute z-[9999] top-full left-0 w-full mt-0.5 bg-white border border-slate-200 rounded-lg shadow-xl max-h-44 overflow-y-auto">
                                {(COMMENT_SUBJECTS.includes(isCustomSubject ? '' : messageDraft.subject || '')
                                  ? COMMENT_SUBJECTS
                                  : COMMENT_SUBJECTS.filter(s => s.toLowerCase().includes((isCustomSubject ? '' : messageDraft.subject || '').toLowerCase()))
                                ).map((subject, idx) => (
                                  <div
                                    key={idx}
                                    ref={(el) => (subjectRefs.current[idx] = el)}
                                    className={`px-3 py-3 cursor-pointer text-sm border-b last:border-b-0 border-slate-100 transition-colors ${activeSubjectIndex === idx ? 'bg-blue-50 text-blue-700 font-bold' : 'hover:bg-blue-50 text-slate-700'}`}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      if (subject === 'Others') {
                                        setIsCustomSubject(true);
                                        setMessageDraft((prev) => ({ ...prev, subject: '' }));
                                      } else {
                                        setIsCustomSubject(false);
                                        setMessageDraft((prev) => ({ ...prev, subject }));
                                      }
                                      setShowSubjectDropdown(false);
                                    }}
                                  >
                                    {subject}
                                  </div>
                                ))}
                              </div>
                            )}
                            {isCustomSubject && (
                              <div className="mt-1.5 relative">
                                <input
                                  autoFocus
                                  value={messageDraft.subject}
                                  onChange={(e) => setMessageDraft((prev) => ({ ...prev, subject: e.target.value }))}
                                  className="w-full border border-blue-300 rounded-lg text-sm p-3 pr-10 outline-none focus:border-blue-500 transition-colors"
                                  placeholder="Type custom subject..."
                                />
                                <button
                                  type="button"
                                  onClick={() => { setIsCustomSubject(false); setMessageDraft((prev) => ({ ...prev, subject: '' })); }}
                                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 transition-colors"
                                  title="Clear custom subject"
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                </button>
                              </div>
                            )}
                          </div>

                          {/* WYSIWYG Editor */}
                          <div className="border border-slate-300 bg-white rounded-lg overflow-hidden flex flex-col mt-2 min-h-[300px] shadow-sm">
                            <Editor
                              value={messageDraft.description}
                              onChange={(e) => setMessageDraft((prev) => ({ ...prev, description: e.target.value }))}
                              containerProps={{ style: { resize: 'vertical', height: '100%', minHeight: '300px' } }}
                            />
                          </div>
                        </div>

                        {/* Footer */}
                        <div className="p-4 bg-slate-50 border-t flex justify-between items-center shrink-0">
                          <div className="flex items-center gap-3">
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              id="mail-attachment-detail"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files[0];
                                if (!file) return;
                                const reader = new FileReader();
                                setAttachUploadProgress(0);
                                reader.onprogress = (event) => {
                                  if (event.lengthComputable) {
                                    const pct = Math.round((event.loaded / event.total) * 100);
                                    setAttachUploadProgress(pct);
                                  }
                                };
                                reader.onload = () => {
                                  setMessageDraft((prev) => ({
                                    ...prev,
                                    attachment: reader.result,
                                    attachmentName: file.name,
                                    attachmentType: file.type
                                  }));
                                  setAttachUploadProgress(100);
                                  setTimeout(() => setAttachUploadProgress(null), 1500);
                                };
                                reader.onerror = () => {
                                  setAttachUploadProgress(null);
                                  toast.error("Failed to read file");
                                };
                                reader.readAsDataURL(file);
                              }}
                            />
                            <label
                              htmlFor="mail-attachment-detail"
                              className="flex items-center gap-2 px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-bold rounded-md cursor-pointer transition-colors whitespace-nowrap"
                            >
                              <Paperclip size={16} /> Attach Files
                            </label>
                            {/* Upload Progress Bar */}
                            {attachUploadProgress !== null && attachUploadProgress < 100 && (
                              <div className="w-40 flex flex-col justify-center">
                                <div className="bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className="h-1.5 bg-blue-500 rounded-full transition-all duration-200"
                                    style={{ width: `${attachUploadProgress}%` }}
                                  />
                                </div>
                                <p className="text-[9px] text-blue-600 font-bold mt-1">Reading file... {attachUploadProgress}%</p>
                              </div>
                            )}
                            {messageDraft.attachment && attachUploadProgress === null && (
                              <span className="whitespace-nowrap text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-1.5 rounded-md border border-emerald-200 flex items-center gap-1.5 shadow-sm">
                                ✓ {messageDraft.attachmentName}
                                <button type="button" onClick={() => { setMessageDraft(prev => ({ ...prev, attachment: null, attachmentName: '', attachmentType: '' })); }} className="text-emerald-600/60 hover:text-rose-600 transition-colors ml-1"><X size={12} strokeWidth={2.5} /></button>
                              </span>
                            )}
                          </div>

                          <div className="flex gap-3 relative items-center">
                            {sendUploadProgress !== null && (
                              <div className="absolute -top-6 right-0 flex items-center gap-2">
                                <span className="text-[10px] font-bold text-blue-600">Uploading {sendUploadProgress}%</span>
                                <div className="w-24 h-1.5 bg-blue-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-blue-600 rounded-full transition-all duration-200"
                                    style={{ width: `${sendUploadProgress}%` }}
                                  />
                                </div>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => saveAndSendMessage(true)}
                              className="px-8 py-2 bg-[#ff6b00] hover:bg-[#e66000] text-white rounded-md font-bold shadow-md transition-colors text-sm flex items-center justify-center min-w-[120px]"
                              disabled={isSendingMessage}
                            >
                              {sendUploadProgress !== null ? 'Sending...' : 'Send'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowAddMessage(false)}
                              className="px-8 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md font-bold shadow-md transition-colors text-sm"
                              disabled={isSendingMessage}
                            >
                              Close
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>,
                    document.body
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Section: Candidate Profile */}
        <div className="overflow-hidden">
          <AnimatePresence>
            {activeTab === 'profile' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="p-6 pt-1">
                  {/* Basic & Contact Info */}
                  <div className="mb-6">
                    <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest mb-3 border-b border-slate-100 pb-1">Basic & Contact Info</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
                      <EditableProfileField label={lead.domain?.toLowerCase() === 'college contacts' ? "Name of the college" : "First Name"} fieldKey="student_name" lead={lead} profileDraft={profileDraft} setProfileDraft={setProfileDraft} />
                      {lead.domain?.toLowerCase() !== 'college contacts' && (
                        <EditableProfileField label="Last Name" fieldKey="last_name" lead={lead} profileDraft={profileDraft} setProfileDraft={setProfileDraft} />
                      )}
                      <EditableProfileField label="Passport" fieldKey="passport_no" lead={{...lead, passport_no: lead.passport_number || lead.passport_no}} profileDraft={profileDraft} setProfileDraft={setProfileDraft} />
                      <EditableProfileField label="Phone" fieldKey="phone" lead={lead} profileDraft={profileDraft} setProfileDraft={setProfileDraft} />
                      <EditableProfileField label={lead.domain?.toLowerCase() === 'college contacts' ? "Mail ID" : "Email"} fieldKey="email" lead={lead} profileDraft={profileDraft} setProfileDraft={setProfileDraft} />
                    </div>
                  </div>

                  {/* System & Source Info */}
                  <div className="mb-6">
                    <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest mb-3 border-b border-slate-100 pb-1">System & Source Info</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
                      <InfoRow label="Domain" value={lead.domain || "N/A"} />
                      <InfoRow label={lead.domain?.toLowerCase() === 'college contacts' ? "Purpose of visit" : "Category"} value={lead.category || "N/A"} />
                      {lead.domain?.toLowerCase() !== 'college contacts' && (
                        <InfoRow label="Interest" value={lead.interested_in || "General Enquiry"} />
                      )}
                      <EditableProfileField label="Source" fieldKey="source" lead={lead} profileDraft={profileDraft} setProfileDraft={setProfileDraft} />
                      <InfoRow label="Source Type" value={(() => {
                        const st = (lead.source_type === 'Franchise') ? 'Franchise' :
                          ((lead.company_name && !['-', 'Bluestone', 'BGOI', 'Bluestone Group of Institutions'].includes(lead.company_name)) ? 'Agent' : (lead.source_type || 'Own'));
                        return st;
                      })()} />
                      <InfoRow label="Status" value={lead.status || "New"} />
                      <InfoRow label="Assigned" value={lead.assigned_to_name || "Unassigned"} />
                      <InfoRow label="Manager" value={lead.assigned_by_name || "System Admin"} />
                      <InfoRow label="Created" value={formatToLocalDateTime(lead.created_at)} />
                      <InfoRow label="Updated" value={formatToLocalDateTime(lead.updated_at)} />
                    </div>
                  </div>

                  {/* Additional / Overseas Details */}
                  {lead.domain?.toLowerCase().includes('overseas') && (
                    <div className="mb-6">
                      <p className="text-[10px] font-bold uppercase text-blue-400 tracking-widest mb-3 border-b border-blue-50 pb-1">Application & University Details</p>
                      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
                        <EditableProfileField label="Intake" fieldKey="intake" lead={lead} profileDraft={profileDraft} setProfileDraft={setProfileDraft} />
                        <EditableProfileField label="Student ID (Uni)" fieldKey="university_student_id" lead={lead} profileDraft={profileDraft} setProfileDraft={setProfileDraft} />
                        <EditableProfileField label="University Name" fieldKey="university_name" lead={lead} profileDraft={profileDraft} setProfileDraft={setProfileDraft} />
                        <EditableProfileField label="Course Name" fieldKey="course_name" lead={lead} profileDraft={profileDraft} setProfileDraft={setProfileDraft} />
                      </div>
                    </div>
                  )}

                  {/* Save Button for Drafts */}
                  {Object.values(profileDraft).some(val => val && String(val).trim() !== "") && (
                    <div className="flex justify-end border-t border-slate-100 pt-4">
                      <button
                        onClick={saveProfileDetails}
                        className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-md transition-colors text-xs flex items-center justify-center tracking-wide"
                      >
                        Save Additional Info
                      </button>
                    </div>
                  )}
                </div>

                {/* --- INITIAL REMARKS --- */}
                <div className="p-6 pt-2 border-t border-slate-100 mt-4">
                  <div className="space-y-4">
                    <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Initial Remarks</p>
                    <textarea
                      value={remarksDraft}
                      onChange={(e) => setRemarksDraft(e.target.value)}
                      readOnly={!!lead.remarks}
                      className={`w-full min-h-[140px] p-5 text-sm border-2 rounded-2xl outline-none transition-all font-medium leading-relaxed 
                        ${!!lead.remarks
                          ? "bg-slate-100/50 border-slate-200 text-slate-500 cursor-not-allowed select-none"
                          : "bg-slate-50/50 border-slate-100 focus:ring-4 ring-amber-500/10 focus:border-amber-500/20"
                        }
                      `}
                      placeholder={!!lead.remarks ? "No initial remarks set" : "Enter the primary system record for this lead..."}
                    />
                    {!lead.remarks && (
                      <button
                        onClick={saveRemarks}
                        className="px-8 py-3 text-[10px] font-bold rounded-xl bg-slate-900 text-white hover:bg-black transition-all shadow-lg active:scale-95 uppercase tracking-widest"
                      >
                        Lock & Save Initial Remarks
                      </button>
                    )}
                  </div>
                  {(lead.domain?.toLowerCase() === 'franchise' || lead.domain?.toLowerCase() === 'college contacts') && (
                    <div className="pt-6 mt-6 border-t border-slate-100">
                      <p className="text-[10px] font-bold uppercase text-indigo-400 tracking-widest mb-4">
                        {lead.domain?.toLowerCase() === 'college contacts' ? 'College Comments / Extra Info' : 'Additional Comments'}
                      </p>
                      <textarea
                        value={franchiseCommentsDraft}
                        onChange={(e) => setFranchiseCommentsDraft(e.target.value)}
                        className="w-full min-h-[140px] p-5 text-sm border-2 rounded-2xl outline-none transition-all font-medium leading-relaxed bg-slate-50/50 border-slate-100 focus:ring-4 ring-indigo-500/10 focus:border-indigo-500/20"
                        placeholder="Enter additional comments, notes, or updates..."
                      />
                      <button
                        onClick={saveFranchiseComments}
                        className="mt-4 px-8 py-3 text-[10px] font-bold rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-all active:scale-95 uppercase tracking-widest"
                      >
                        Save Comments
                      </button>
                    </div>
                  )}
                  {lead.domain?.toLowerCase() === 'college contacts' && (
                    <div className="pt-6 mt-6 border-t border-slate-100">
                      <p className="text-[10px] font-bold uppercase text-blue-500 tracking-widest mb-4">Persons & Contacts</p>
                      <div className="space-y-2">
                        {collegeContactsDraft.map((contact, idx) => (
                          <div key={idx} className="flex gap-2 items-center">
                            <input
                              type="text"
                              value={contact.name}
                              onChange={(e) => {
                                const newC = [...collegeContactsDraft];
                                newC[idx].name = e.target.value;
                                setCollegeContactsDraft(newC);
                              }}
                              placeholder="Person Name"
                              className="flex-1 p-2 border rounded text-xs bg-slate-50/50"
                            />
                            <input
                              type="text"
                              value={contact.phone}
                              onChange={(e) => {
                                const newC = [...collegeContactsDraft];
                                newC[idx].phone = e.target.value;
                                setCollegeContactsDraft(newC);
                              }}
                              placeholder="Contact Number"
                              className="flex-1 p-2 border rounded text-xs bg-slate-50/50"
                            />
                            <button onClick={() => setCollegeContactsDraft(collegeContactsDraft.filter((_, i) => i !== idx))} className="text-red-500 hover:text-red-600 p-2"><Trash2 size={16} /></button>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2 mt-4">
                        <button onClick={() => setCollegeContactsDraft([...collegeContactsDraft, { name: '', phone: '' }])} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded font-bold transition-all">+ Add Contact</button>
                        <button onClick={saveCollegeContacts} className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs rounded font-bold transition-all">Save Contacts</button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Initial remarks section merged into profile tab */}

        {/* Section: Payments */}
        <div className="overflow-hidden">
          <AnimatePresence>
            {activeTab === 'payments' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="p-8 pt-2 space-y-6">
                  <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Fee Tracking Console</p>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Payment Status</label>
                      <select
                        disabled={!canEditPayments}
                        value={paymentDraft.payment_status}
                        onChange={(e) => setPaymentDraft((prev) => ({ ...prev, payment_status: e.target.value }))}
                        className={`w-full border rounded-xl px-4 py-4 text-sm font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-4 ring-rose-500/5" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                      >
                        {lead.status === "Dropped" ? (
                          <>
                            <optgroup label="Refund Options">
                              <option value="Partial refund">PARTIAL REFUND</option>
                              <option value="Fully refund">FULLY REFUND</option>
                              <option value="No refund">NO REFUND</option>
                              <option value="Refund pending">REFUND PENDING</option>
                            </optgroup>
                            <optgroup label="Re-Enrollment Options">
                              <option value="Advance payment">ADVANCE PAYMENT</option>
                              <option value="Partial Payment">PARTIAL PAYMENT</option>
                              <option value="Full payment">FULL PAYMENT</option>
                              <option value="No Fee">NO FEE</option>
                              <option value="Pending payment">PENDING PAYMENT</option>
                            </optgroup>
                          </>
                        ) : (
                          <>
                            <option value="Advance payment">ADVANCE PAYMENT</option>
                            <option value="Partial Payment">PARTIAL PAYMENT</option>
                            <option value="Full payment">FULL PAYMENT</option>
                            <option value="No Fee">NO FEE</option>
                            <option value="Pending payment">PENDING PAYMENT</option>
                          </>
                        )}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Payment Date</label>
                      <input
                        type="date"
                        disabled={!canEditPayments}
                        value={paymentDraft.payment_date || ""}
                        onChange={(e) => setPaymentDraft((prev) => ({ ...prev, payment_date: e.target.value }))}
                        className={`w-full border rounded-xl px-4 py-4 text-sm font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-4 ring-rose-500/5" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Total Course Fee</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        disabled={!canEditPayments}
                        value={paymentDraft.total_fees}
                        onChange={(e) => setPaymentDraft((prev) => ({ ...prev, total_fees: e.target.value }))}
                        className={`w-full border rounded-xl px-4 py-4 text-sm font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-4 ring-rose-500/5" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                        placeholder="0.00"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Total Paid Amount</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        disabled={!canEditPayments}
                        value={paymentDraft.paid_amount}
                        onChange={(e) => setPaymentDraft((prev) => ({ ...prev, paid_amount: e.target.value }))}
                        className={`w-full border rounded-xl px-4 py-4 text-sm font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-4 ring-rose-500/5" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-2">
                    <button
                      onClick={viewPaymentHistory}
                      className="flex items-center gap-2 px-4 py-2 text-[10px] font-bold rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all shadow-sm active:scale-95 uppercase tracking-widest"
                    >
                      <History size={14} /> View Payment History
                    </button>
                  </div>

                  {/* If lead is in the Overseas domain, show the premium milestone and university tables */}
                  {lead?.domain?.toLowerCase().includes("overseas") && (
                    <div className="space-y-6 pt-2">
                      {/* Section 1: Milestone Details */}
                      <div className="border border-slate-200 rounded-2xl bg-slate-50/50 p-6 space-y-4 shadow-sm">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                          <p className="text-[11px] font-black uppercase tracking-wider text-slate-800">
                            Milestone Payment Details (Registration, Offer, Visa)
                          </p>
                          <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                            Overseas Track
                          </span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-slate-100/80 text-slate-500 font-extrabold uppercase text-[9px] tracking-wider rounded-xl">
                                <th className="py-3 px-4 rounded-l-xl w-1/5">Milestone</th>
                                <th className="py-3 px-2 w-[15%]">Date</th>
                                <th className="py-3 px-2 w-[15%]">Amount</th>
                                <th className="py-3 px-2 w-[15%]">Payment Status</th>
                                <th className="py-3 px-2 w-[15%]">Amount Paid</th>
                                <th className="py-3 px-4 text-right rounded-r-xl w-1/5">Balance</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {(() => {
                                const defaultMilestones = [
                                  { key: "registration_fee", label: "Registration Fee" },
                                  { key: "after_offer", label: "After Offer" },
                                  { key: "before_visa", label: "Before Visa" }
                                ];
                                const milestonesObj = paymentDraft.extra_financials?.overseas_milestones || {};
                                const dynamicMilestoneKeys = Object.keys(milestonesObj).filter(k => !defaultMilestones.find(d => d.key === k));

                                const allMilestones = [
                                  ...defaultMilestones,
                                  ...dynamicMilestoneKeys.map(k => ({ key: k, label: milestonesObj[k].label || "Custom Fee", isDynamic: true }))
                                ];

                                return allMilestones.map(({ key, label, isDynamic }) => {
                                  const m = milestonesObj[key] || { amount: 0, status: "Unpaid", paid: 0, date: "" };
                                  const balance = Math.max(0, (m.amount || 0) - (m.paid || 0));
                                  return (
                                    <tr key={key} className="hover:bg-slate-100/30 transition-colors">
                                      <td className="py-4 px-4 pr-2">
                                        <div className="flex items-center gap-2">
                                          {isDynamic && canEditPayments ? (
                                            <>
                                              <button type="button" onClick={() => handleRemoveMilestone(key)} className="text-rose-500 hover:bg-rose-100 p-1 rounded transition-colors" title="Remove">
                                                <Trash2 size={14} />
                                              </button>
                                              <input
                                                type="text"
                                                value={m.label || label}
                                                onChange={(e) => handleMilestoneChange(key, "label", e.target.value)}
                                                className="w-full border-b border-dashed border-slate-300 px-1 py-1 text-xs font-bold bg-transparent outline-none focus:border-rose-500 uppercase tracking-tight text-slate-800"
                                                placeholder="Fee Name"
                                              />
                                            </>
                                          ) : (
                                            <>
                                              <span className="w-1.5 h-6 rounded-full bg-rose-500 shadow-sm shadow-rose-200 shrink-0"></span>
                                              <span className="font-extrabold text-slate-800 tracking-tight uppercase text-xs">
                                                {m.label || label}
                                              </span>
                                            </>
                                          )}
                                        </div>
                                      </td>
                                      <td className="py-2 px-2 pr-3">
                                        <input
                                          type="date"
                                          disabled={!canEditPayments}
                                          value={m.date || ""}
                                          onChange={(e) => handleMilestoneChange(key, "date", e.target.value)}
                                          className={`w-full border rounded-xl px-2 py-2 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-rose-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                        />
                                      </td>
                                      <td className="py-2 px-2 pr-3">
                                        <input
                                          type="number"
                                          min="0"
                                          step="0.01"
                                          disabled={!canEditPayments}
                                          value={m.amount || ""}
                                          onChange={(e) => handleMilestoneChange(key, "amount", e.target.value)}
                                          className={`w-full border rounded-xl px-3 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-rose-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                          placeholder="0.00"
                                        />
                                      </td>
                                      <td className="py-2 px-2 pr-3">
                                        <select
                                          disabled={!canEditPayments}
                                          value={m.status || "Pending payment"}
                                          onChange={(e) => handleMilestoneChange(key, "status", e.target.value)}
                                          className={`w-full border rounded-xl px-2 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-rose-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                        >
                                          <option value="Advance payment">ADVANCE</option>
                                          <option value="Partial Payment">PARTIAL</option>
                                          <option value="Full payment">FULL</option>
                                          <option value="No Fee">NO FEE</option>
                                          <option value="Pending payment">PENDING</option>
                                        </select>
                                      </td>
                                      <td className="py-2 px-2 pr-3">
                                        <input
                                          type="number"
                                          min="0"
                                          step="0.01"
                                          disabled={!canEditPayments}
                                          value={m.paid || ""}
                                          onChange={(e) => handleMilestoneChange(key, "paid", e.target.value)}
                                          className={`w-full border rounded-xl px-3 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-rose-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                          placeholder="0.00"
                                        />
                                      </td>
                                      <td className="py-4 px-4 text-right font-black text-rose-600 tabular-nums text-xs">
                                        {balance.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                                      </td>
                                    </tr>
                                  );
                                });
                              })()}
                            </tbody>
                          </table>
                          {canEditPayments && (
                            <div className="mt-4 px-2">
                              <button
                                type="button"
                                onClick={handleAddDynamicMilestone}
                                className="flex items-center gap-1 text-[10px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-2 rounded-lg transition-colors uppercase tracking-widest"
                              >
                                <Plus size={14} /> Add Other Payment
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Section 2: University payment details */}
                      <div className="border border-slate-200 rounded-2xl bg-slate-50/50 p-6 space-y-4 shadow-sm">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                          <p className="text-[11px] font-black uppercase tracking-wider text-slate-800">
                            Universities Payment Details (Tuition, Living, Accommodation)
                          </p>
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                            Finances Track
                          </span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-slate-100/80 text-slate-500 font-extrabold uppercase text-[9px] tracking-wider rounded-xl">
                                <th className="py-3 px-4 rounded-l-xl w-[20%]">Fee Type</th>
                                <th className="py-3 px-2 w-[12%]">Date</th>
                                <th className="py-3 px-2 w-[13%]">Allotted Value</th>
                                <th className="py-3 px-2 w-[13%]">Maintained Value</th>
                                <th className="py-3 px-2 w-[14%]">Payment Status</th>
                                <th className="py-3 px-2 w-[13%]">Amount Paid</th>
                                <th className="py-3 px-4 text-right rounded-r-xl w-[15%]">Balance</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {(() => {
                                const defaultUniversityFees = [
                                  { key: "tution_fee", label: "Tuition Fee" },
                                  { key: "living_cost", label: "Living Cost" },
                                  { key: "accommodation", label: "Accommodation" }
                                ];
                                const uniFeesObj = paymentDraft.extra_financials?.university_fees || {};
                                const dynamicUniFeeKeys = Object.keys(uniFeesObj).filter(k => !defaultUniversityFees.find(d => d.key === k));

                                const allUniversityFees = [
                                  ...defaultUniversityFees,
                                  ...dynamicUniFeeKeys.map(k => ({ key: k, label: uniFeesObj[k].label || "Custom Fee", isDynamic: true }))
                                ];

                                return allUniversityFees.map(({ key, label, isDynamic }) => {
                                  const f = uniFeesObj[key] || { allotted: 0, maintained: 0, status: "Unpaid", paid: 0, date: "" };
                                  const balance = Math.max(0, (f.allotted || 0) - (f.paid || 0));
                                  return (
                                    <tr key={key} className="hover:bg-slate-100/30 transition-colors">
                                      <td className="py-4 px-4 pr-2">
                                        <div className="flex items-center gap-2">
                                          {isDynamic && canEditPayments ? (
                                            <>
                                              <button type="button" onClick={() => handleRemoveUniversityFee(key)} className="text-amber-500 hover:bg-amber-100 p-1 rounded transition-colors" title="Remove">
                                                <Trash2 size={14} />
                                              </button>
                                              <input
                                                type="text"
                                                value={f.label || label}
                                                onChange={(e) => handleUniversityFeeChange(key, "label", e.target.value)}
                                                className="w-full border-b border-dashed border-slate-300 px-1 py-1 text-xs font-bold bg-transparent outline-none focus:border-amber-500 uppercase tracking-tight text-slate-800"
                                                placeholder="Fee Name"
                                              />
                                            </>
                                          ) : (
                                            <>
                                              <span className="w-1.5 h-6 rounded-full bg-amber-500 shadow-sm shadow-amber-200 shrink-0"></span>
                                              <span className="font-extrabold text-slate-800 tracking-tight uppercase text-xs">
                                                {f.label || label}
                                              </span>
                                            </>
                                          )}
                                        </div>
                                      </td>
                                      <td className="py-2 px-2 pr-3">
                                        <input
                                          type="date"
                                          disabled={!canEditPayments}
                                          value={f.date || ""}
                                          onChange={(e) => handleUniversityFeeChange(key, "date", e.target.value)}
                                          className={`w-full border rounded-xl px-2 py-2 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-amber-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                        />
                                      </td>
                                      <td className="py-2 px-2 pr-3">
                                        <input
                                          type="number"
                                          min="0"
                                          step="0.01"
                                          disabled={!canEditPayments}
                                          value={f.allotted || ""}
                                          onChange={(e) => handleUniversityFeeChange(key, "allotted", e.target.value)}
                                          className={`w-full border rounded-xl px-2 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-amber-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                          placeholder="0.00"
                                        />
                                      </td>
                                      <td className="py-2 px-2 pr-3">
                                        <input
                                          type="number"
                                          min="0"
                                          step="0.01"
                                          disabled={!canEditPayments}
                                          value={f.maintained || ""}
                                          onChange={(e) => handleUniversityFeeChange(key, "maintained", e.target.value)}
                                          className={`w-full border rounded-xl px-2 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-amber-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                          placeholder="0.00"
                                        />
                                      </td>
                                      <td className="py-2 px-2 pr-3">
                                        <select
                                          disabled={!canEditPayments}
                                          value={f.status || "Pending payment"}
                                          onChange={(e) => handleUniversityFeeChange(key, "status", e.target.value)}
                                          className={`w-full border rounded-xl px-2 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-amber-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                        >
                                          <option value="Advance payment">ADVANCE</option>
                                          <option value="Partial Payment">PARTIAL</option>
                                          <option value="Full payment">FULL</option>
                                          <option value="No Fee">NO FEE</option>
                                          <option value="Pending payment">PENDING</option>
                                        </select>
                                      </td>
                                      <td className="py-2 px-2 pr-3">
                                        <input
                                          type="number"
                                          min="0"
                                          step="0.01"
                                          disabled={!canEditPayments}
                                          value={f.paid || ""}
                                          onChange={(e) => handleUniversityFeeChange(key, "paid", e.target.value)}
                                          className={`w-full border rounded-xl px-2 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-amber-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                          placeholder="0.00"
                                        />
                                      </td>
                                      <td className="py-4 px-4 text-right font-black text-amber-600 tabular-nums text-xs">
                                        {balance.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                                      </td>
                                    </tr>
                                  );
                                });
                              })()}
                            </tbody>
                          </table>
                          {canEditPayments && (
                            <div className="mt-4 px-2">
                              <button
                                type="button"
                                onClick={handleAddDynamicUniversityFee}
                                className="flex items-center gap-1 text-[10px] font-bold text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100 px-3 py-2 rounded-lg transition-colors uppercase tracking-widest"
                              >
                                <Plus size={14} /> Add Other Payment
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {canEditPayments && (
                    <button
                      onClick={savePayment}
                      className="w-full py-4 text-[10px] font-bold rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-all shadow-lg shadow-rose-100 active:scale-98 uppercase tracking-widest"
                    >
                      Update Financial Details
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Section: Documents */}
        <div className="overflow-hidden">
          <AnimatePresence>
            {activeTab === 'documents' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <DocumentManager
                  leadId={leadId}
                  leadName={lead?.student_name || ""}
                  leadEmail={lead?.email || ""}
                  leadCode={lead?.lead_code || leadId}
                  isAdminTier={isAdminTier}
                  onStatsUpdate={setDocStats}
                  isOverseas={lead?.domain?.toLowerCase().includes('overseas')}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* History Modal (Stays external to expansion logic) */}
      {showHistory && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-slate-50/50">
              <div>
                <h3 className="font-black text-slate-800 uppercase tracking-tight">Message Version History</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Audit trail for tracking changes</p>
              </div>
              <button onClick={() => setShowHistory(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 hover:text-rose-600 transition-colors shadow-sm font-black">
                ×
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 sticky top-0 z-10">
                  <tr className="text-[9px] uppercase text-slate-500 font-black">
                    <th className="p-3 border-b">Version Detail</th>
                    <th className="p-3 border-b">Modified By</th>
                    <th className="p-3 border-b">Modified At</th>
                  </tr>
                </thead>
                <tbody>
                  {historyData.length === 0 ? (
                    <tr><td colSpan={3} className="p-8 text-center text-slate-400 font-bold">NO HISTORY VERSIONS FOUND</td></tr>
                  ) : (
                    historyData.map((h, i) => (
                      <tr key={h.id || i} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors align-top">
                        <td className="p-3 space-y-2">
                          <div>
                            <p className="text-[9px] font-black text-blue-600 uppercase tracking-tighter">Subject</p>
                            <p className="font-bold text-slate-700">{h.subject}</p>
                          </div>
                          <div className="pt-1">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Description</p>
                            <div className="text-slate-600 whitespace-pre-wrap leading-relaxed">
                              {(() => {
                                let text = h.description || '';
                                text = text.replace(/&lt;/g, '<').replace(/&gt;/g, '>');
                                text = text.replace(/<(br|p|div|li)[^>]*>/gi, '\n');
                                text = text.replace(/<[^>]+>/g, '');
                                text = text.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
                                return text.replace(/\n\s*\n/g, '\n\n').trim();
                              })()}
                            </div>
                          </div>
                          {h.attachment_name && (
                            <div className="pt-1 flex items-center gap-1.5 text-blue-600 font-bold text-[9px] bg-blue-50/50 p-1.5 rounded-lg w-fit">
                              📎 {h.attachment_name}
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <p className="font-black text-slate-700 uppercase tracking-tighter">{h.edited_by_name || "User"}</p>
                          <p className="text-[10px] text-slate-400 font-medium">{h.edited_by_role || "Staff"}</p>
                        </td>
                        <td className="p-3 text-slate-500 whitespace-nowrap tabular-nums">
                          {formatToLocalDateTime(h.edited_at)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button onClick={() => setShowHistory(false)} className="px-6 py-2 text-[10px] font-black rounded-xl bg-slate-800 text-white hover:bg-black transition-all uppercase tracking-widest">
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment History Modal */}
      {showPaymentHistory && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-slate-50/50">
              <div>
                <h3 className="font-black text-slate-800 uppercase tracking-tight">Payment History</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Audit trail of financial changes</p>
              </div>
              <button onClick={() => setShowPaymentHistory(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 hover:text-rose-600 transition-colors shadow-sm font-black">
                ×
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 sticky top-0 z-10">
                  <tr className="text-[9px] uppercase text-slate-500 font-black">
                    <th className="p-3 border-b">Field Changed</th>
                    <th className="p-3 border-b">Old Value</th>
                    <th className="p-3 border-b">New Value</th>
                    <th className="p-3 border-b">Modified By</th>
                    <th className="p-3 border-b">Modified At</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentHistoryData.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-slate-400 font-bold">NO PAYMENT HISTORY FOUND</td></tr>
                  ) : (
                    paymentHistoryData.map((h, i) => (
                      <tr key={i} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors align-middle">
                        <td className="p-3 font-bold text-slate-700 capitalize">
                          {h.field_name.replace('_', ' ')}
                        </td>
                        <td className="p-3 text-slate-500">
                          {h.old_value || "-"}
                        </td>
                        <td className="p-3 text-slate-800 font-bold">
                          {h.new_value || "-"}
                        </td>
                        <td className="p-3">
                          <p className="font-black text-slate-700 uppercase tracking-tighter">{h.changed_by || "System"}</p>
                        </td>
                        <td className="p-3 text-slate-500 whitespace-nowrap tabular-nums">
                          {formatToLocalDateTime(h.changed_at)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button onClick={() => setShowPaymentHistory(false)} className="px-6 py-2 text-[10px] font-black rounded-xl bg-slate-800 text-white hover:bg-black transition-all uppercase tracking-widest">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const InfoRow = ({ label, value }) => (
  <div className="p-2 border border-slate-50 rounded-lg hover:bg-slate-50 transition-colors">
    <p className="text-[8px] font-black uppercase text-slate-400 mb-0.5 tracking-tighter">{label}</p>
    <p className="text-xs font-bold text-slate-700 truncate" title={value}>{value}</p>
  </div>
);

const EditableProfileField = ({ label, fieldKey, lead, profileDraft, setProfileDraft, type = "text" }) => {
  const existingValue = lead[fieldKey];
  const hasValue = existingValue && String(existingValue).trim() !== "";

  if (hasValue) {
    return (
      <div className="p-2 border border-slate-50 rounded-lg hover:bg-slate-50 transition-colors">
        <p className="text-[8px] font-black uppercase text-slate-400 mb-0.5 tracking-tighter">{label}</p>
        <p className="text-xs font-bold text-slate-700 truncate" title={existingValue}>{existingValue}</p>
      </div>
    );
  }

  if (fieldKey === 'source') {
    return (
      <div className="p-2 border border-blue-50 rounded-lg bg-blue-50/30 transition-colors">
        <p className="text-[8px] font-black uppercase text-blue-400 mb-0.5 tracking-tighter">{label} <span className="text-[7px] text-blue-300">(Add)</span></p>
        <SourceSelect
          value={profileDraft[fieldKey] || ''}
          onChange={(src) => setProfileDraft(prev => ({ ...prev, [fieldKey]: src }))}
          placeholder="Select Source"
          selectClassName="w-full bg-white border border-blue-100 rounded px-2 py-1 text-xs font-bold text-slate-700 outline-none focus:border-blue-400 focus:ring-2 ring-blue-500/20 transition-all cursor-pointer"
          inputClassName="w-full bg-white border border-blue-200 rounded px-2 py-1 text-xs font-bold text-slate-700 outline-none mt-1 focus:border-blue-400 focus:ring-2 ring-blue-500/20"
        />
      </div>
    );
  }

  return (
    <div className="p-2 border border-blue-50 rounded-lg bg-blue-50/30 transition-colors">
      <p className="text-[8px] font-black uppercase text-blue-400 mb-0.5 tracking-tighter">{label} <span className="text-[7px] text-blue-300">(Add)</span></p>
      <input
        type={type}
        value={profileDraft[fieldKey] || ''}
        onChange={(e) => setProfileDraft(prev => ({ ...prev, [fieldKey]: e.target.value }))}
        className="w-full bg-white border border-blue-100 rounded px-2 py-1 text-xs font-bold text-slate-700 outline-none focus:border-blue-400 focus:ring-2 ring-blue-500/20 transition-all"
        placeholder={`Enter ${label}...`}
      />
    </div>
  );
};

const FilePreviewModal = ({ file, onClose }) => {
  if (!file) return null;
  const fileType = String(file.type || "").toLowerCase();
  const fileUrl = String(file.url || "").toLowerCase();
  const isPDF = fileType === "pdf" || fileUrl.endsWith(".pdf");

  useEffect(() => {
    const mainEl = document.querySelector("main.portal-content");
    const originalBodyOverflow = document.body.style.overflow;
    const originalMainOverflow = mainEl ? mainEl.style.overflow : "";

    document.body.style.overflow = "hidden";
    if (mainEl) {
      mainEl.style.overflow = "hidden";
    }

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      if (mainEl) {
        mainEl.style.overflow = originalMainOverflow;
      }
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 backdrop-blur-sm bg-black/40 flex items-center justify-center z-[9999] p-4 md:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-5xl h-[85vh] min-h-[450px] max-h-[90vh] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col relative border border-white/20 my-auto">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
              <FileText size={24} />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-lg uppercase tracking-tight">{file.name}</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Document Preview</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.open(file.url, '_blank')}
              className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
            >
              Open in new tab
            </button>
            <button
              onClick={onClose}
              className="p-3 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-2xl transition-all active:scale-95"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-50 p-8 overflow-auto flex items-center justify-center">
          {isPDF ? (
            <iframe
              src={`${file.url}#toolbar=0`}
              className="w-full h-full rounded-xl shadow-inner border border-slate-200"
              title="PDF Preview"
            />
          ) : (
            <img
              src={file.url}
              alt={file.name}
              className="max-w-full max-h-full object-contain rounded-xl shadow-2xl border border-white p-2 bg-white"
            />
          )}
        </div>

        <div className="p-4 bg-white border-t border-slate-100 flex justify-center">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">Bluestone Secure Document Viewer</p>
        </div>
      </div>
    </div>,
    document.body
  );
};

const DocRow = ({ req, upload, onUpload, onDelete, onCheck, uploading, isAdminTier, onPreview, isOverseas, leadId }) => {

  const handleDownload = async (path, filename) => {
    try {
      if (leadId) {
        await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/documents/notify-download`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`
          },
          body: JSON.stringify({ filename: filename || "document" })
        }).catch(e => console.error("Notify failed", e));
      }

      const response = await fetch(`${API_BASE_URL_PORTAL}/${path}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename || "document";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error("Failed to download file");
    }
  };

  const displayName = cleanDocumentName(req.document_name);
  const uploadDate = upload?.uploaded_at || upload?.created_at;
  const dateLabel = uploadDate
    ? new Date(uploadDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  return (
    <div className="flex items-center gap-3 py-3 px-4 border-b border-slate-50 hover:bg-slate-50/50 transition-colors group">
      {/* Status Indicator */}
      <div className="shrink-0">
        {upload ? (
          <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-sm">
            <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
        ) : (
          <div className="w-6 h-6 rounded-full border-2 border-slate-200 bg-white" />
        )}
      </div>

      {/* Document Icon + Name */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className={`shrink-0 p-1 rounded ${upload ? 'text-emerald-600' : 'text-slate-400'}`}>
          <FileText size={16} />
        </div>
        <p
          className={`text-[12px] font-semibold truncate cursor-pointer transition-colors ${upload ? 'text-slate-700 hover:text-emerald-600' : 'text-slate-500'
            }`}
          title={displayName}
          onClick={() => upload && onPreview({ url: `${API_BASE_URL_PORTAL}/${upload.file_path}`, name: displayName, type: upload.file_path.split('.').pop() })}
        >
          {displayName}
        </p>
      </div>

      {/* Date */}
      {dateLabel ? (
        <div className="shrink-0 text-right">
          <p className="text-[10px] font-bold text-slate-500 leading-tight">
            {dateLabel.split(' ')[0]} {dateLabel.split(' ')[1]},
          </p>
          <p className="text-[10px] text-slate-400">{dateLabel.split(' ')[2]}</p>
        </div>
      ) : (
        <div className="shrink-0 w-14" />
      )}

      {/* Actions */}
      <div className="flex items-center gap-1 shrink-0">
        {upload ? (
          <>
            <button
              onClick={() => onPreview({ url: `${API_BASE_URL_PORTAL}/${upload.file_path}`, name: displayName, type: upload.file_path.split('.').pop() })}
              className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-all"
              title="View"
            >
              <Eye size={15} />
            </button>
            <button
              onClick={() => handleDownload(upload.file_path, displayName)}
              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-all"
              title="Download"
            >
              <Download size={15} />
            </button>
            {!(isOverseas && upload?.file_path) && (
              <button
                onClick={() => onDelete(upload.id)}
                className="p-1.5 text-rose-400 hover:bg-rose-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                title="Remove"
              >
                <Trash2 size={13} />
              </button>
            )}
          </>
        ) : (
          <label className={`flex items-center gap-1.5 py-1 px-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest cursor-pointer transition-all ${uploading ? 'bg-slate-100 text-slate-400' : 'bg-orange-500 text-white hover:bg-orange-600 shadow-sm'
            }`}>
            {uploading ? (
              <span className="animate-pulse">Uploading...</span>
            ) : (
              <>
                <UploadCloud size={11} />
                Upload
              </>
            )}
            <input
              type="file"
              className="hidden"
              disabled={uploading}
              accept="application/pdf,image/*"
              onChange={(e) => onUpload(e, req.id, req.document_name)}
            />
          </label>
        )}
      </div>
    </div>
  );
};

const cleanDocumentName = (docName) => {
  return String(docName || "").replace(/\s*\((personal id|personal document|educational document|financial document|affidavit document|offer\/cas document|payment receipt|previous visa history|visa filed document)\)/i, "");
};

const categorizeDocument = (docName) => {
  const name = String(docName || "").toLowerCase();

  // 1. Explicit Category Marker Check (100% reliable for custom uploads)
  if (name.includes("(personal id)") || name.includes("(personal document)") || name.includes("(personal)")) return "Personal Documents";
  if (name.includes("(educational document)") || name.includes("(educational)")) return "Educational Documents";
  if (name.includes("(financial document)") || name.includes("(financial)")) return "Financial/Bank Documents";
  if (name.includes("(affidavit document)") || name.includes("(affidavit)")) return "Affidavit Documents";
  if (name.includes("(offer/cas document)") || name.includes("(offer)") || name.includes("(cas)")) return "Offer & CAS Documents";
  if (name.includes("(payment receipt)") || name.includes("(receipt)")) return "Payment Receipts/TT Copy";
  if (name.includes("(previous visa history)") || name.includes("(visa history)")) return "Previous Visa History";
  if (name.includes("(visa filed document)") || name.includes("(visa filed)")) return "Visa Filed Document";

  // 2. Keyword-based Match Check (for predefined requirements)
  // Personal Documents: Passport, Visa, PAN, Aadhaar, National ID, Birth Certificate, Photo ID, etc.
  if (
    name.includes("passport") ||
    name === "visa" ||
    name === "visa copy" ||
    name.startsWith("visa ") ||
    name.endsWith(" visa") ||
    name.includes("pan") ||
    name.includes("aadhaar") ||
    name.includes("aadhar") ||
    name.includes("national id") ||
    name.includes("citizenship") ||
    name.includes("license") ||
    name.includes("birth certificate") ||
    name.includes("personal id") ||
    name.includes("personal document") ||
    name.includes("voter id") ||
    name.includes("nid")
  ) {
    return "Personal Documents";
  }

  // Educational Documents: SSLC, HSC, 10th, 12th, Degree, Diploma, Marksheets, Transcripts, LOR, SOP, Resume, English tests
  if (
    name.includes("marklist") ||
    name.includes("marksheet") ||
    name.includes("transcript") ||
    name.includes("degree") ||
    name.includes("diploma") ||
    name.includes("10th") ||
    name.includes("12th") ||
    name.includes("hsc") ||
    name.includes("sslc") ||
    name.includes("ug ") ||
    name.startsWith("ug ") ||
    name.includes("pg ") ||
    name.startsWith("pg ") ||
    name.includes("masters") ||
    name.includes("bachelor") ||
    name.includes("consolidated") ||
    name.includes("provisional") ||
    name.includes("graduation") ||
    name.includes("educational") ||
    name.includes("certificate") ||
    name.includes("academic") ||
    name.includes("ielts") ||
    name.includes("toefl") ||
    name.includes("pte") ||
    name.includes("duolingo") ||
    name.includes("english test") ||
    name.includes("school") ||
    name.includes("college") ||
    name.includes("lor") ||
    name.includes("recommendation") ||
    name.includes("sop") ||
    name.includes("statement of purpose") ||
    name.includes("resume") ||
    name.includes("cv")
  ) {
    return "Educational Documents";
  }

  // Financial/Bank Documents
  if (
    name.includes("bank") ||
    name.includes("statement") ||
    name.includes("financial") ||
    name.includes("loan") ||
    name.includes("solvency") ||
    name.includes("fd") ||
    name.includes("fixed deposit") ||
    name.includes("sponsor") ||
    name.includes("tax") ||
    name.includes("itr") ||
    name.includes("funds") ||
    name.includes("income")
  ) {
    return "Financial/Bank Documents";
  }

  // Affidavit Documents
  if (
    name.includes("affidavit") ||
    name.includes("stamp") ||
    name.includes("declaration") ||
    name.includes("undertaking") ||
    name.includes("gap")
  ) {
    return "Affidavit Documents";
  }

  // Offer & CAS Documents
  if (
    name.includes("offer") ||
    name.includes("cas") ||
    name.includes("coe") ||
    name.includes("admission") ||
    name.includes("i-20") ||
    name.includes("i20") ||
    name.includes("acceptance")
  ) {
    return "Offer & CAS Documents";
  }

  // Payment Receipts/TT Copy
  if (
    name.includes("receipt") ||
    name.includes("tt copy") ||
    name.includes("payment") ||
    name.includes("transaction") ||
    name.includes("invoice") ||
    name.includes("fees paid") ||
    name.includes("fee receipt") ||
    name.includes("telegraphic")
  ) {
    return "Payment Receipts/TT Copy";
  }

  // Previous Visa History
  if (
    name.includes("previous visa") ||
    name.includes("refusal") ||
    name.includes("travel history") ||
    name.includes("passport stamps") ||
    name.includes("immigration history")
  ) {
    return "Previous Visa History";
  }

  // Visa Filed Document
  if (
    name.includes("visa application") ||
    name.includes("visa file") ||
    name.includes("vaf") ||
    name.includes("appointment") ||
    name.includes("biometric") ||
    name.includes("filed") ||
    name.includes("visa form") ||
    name.includes("visa submission")
  ) {
    return "Visa Filed Document";
  }

  return "Other Documents";
};

const CATEGORIES = [
  {
    name: "Personal Documents",
    icon: User,
    color: "text-rose-600 bg-rose-50 border-rose-200",
    headerBg: "bg-rose-50/60",
    badgeBg: "bg-rose-100 text-rose-700"
  },
  {
    name: "Educational Documents",
    icon: GraduationCap,
    color: "text-indigo-600 bg-indigo-50 border-indigo-200",
    headerBg: "bg-indigo-50/60",
    badgeBg: "bg-indigo-100 text-indigo-700"
  },
  {
    name: "Financial/Bank Documents",
    icon: CreditCard,
    color: "text-emerald-600 bg-emerald-50 border-emerald-200",
    headerBg: "bg-emerald-50/60",
    badgeBg: "bg-emerald-100 text-emerald-700"
  },
  {
    name: "Affidavit Documents",
    icon: PenTool,
    color: "text-amber-600 bg-amber-50 border-amber-200",
    headerBg: "bg-amber-50/60",
    badgeBg: "bg-amber-100 text-amber-700"
  },
  {
    name: "Offer & CAS Documents",
    icon: Award,
    color: "text-sky-600 bg-sky-50 border-sky-200",
    headerBg: "bg-sky-50/60",
    badgeBg: "bg-sky-100 text-sky-700"
  },
  {
    name: "Payment Receipts/TT Copy",
    icon: FileText,
    color: "text-teal-600 bg-teal-50 border-teal-200",
    headerBg: "bg-teal-50/60",
    badgeBg: "bg-teal-100 text-teal-700"
  },
  {
    name: "Previous Visa History",
    icon: History,
    color: "text-violet-600 bg-violet-50 border-violet-200",
    headerBg: "bg-violet-50/60",
    badgeBg: "bg-violet-100 text-violet-700"
  },
  {
    name: "Visa Filed Document",
    icon: Send,
    color: "text-cyan-600 bg-cyan-50 border-cyan-200",
    headerBg: "bg-cyan-50/60",
    badgeBg: "bg-cyan-100 text-cyan-700"
  },
  {
    name: "Other Documents",
    icon: FolderOpen,
    color: "text-slate-600 bg-slate-50 border-slate-200",
    headerBg: "bg-slate-50/60",
    badgeBg: "bg-slate-100 text-slate-700"
  }
];

const AddDocumentsModal = ({ category: initialCategory = "Personal Documents", leadId, leadName, leadEmail, leadCode, onClose, onSuccess }) => {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || "Personal Documents");
  const [file, setFile] = useState(null);
  const [subject, setSubject] = useState("Additional Documents Uploaded");
  const [message, setMessage] = useState("");
  const [includeCandidateBcc, setIncludeCandidateBcc] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setSelectedCategory(initialCategory || "Personal Documents");
  }, [initialCategory]);

  useEffect(() => {
    const mainEl = document.querySelector("main.portal-content");
    const orig = mainEl ? mainEl.style.overflow : "";
    document.body.style.overflow = "hidden";
    if (mainEl) mainEl.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      if (mainEl) mainEl.style.overflow = orig;
    };
  }, []);


  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toast.error("File size exceeds 5 MB"); return; }
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(f.type)) { toast.error("Only PDF and images allowed"); return; }
    setFile(f);
  };

  const handleSend = async () => {
    if (!file) { toast.error("Please attach a file"); return; }
    setSending(true);
    try {
      // Auto-derive document name from filename (strip extension)
      const docName = file.name.replace(/\.[^.]+$/, '');
      // Append category marker
      const markers = {
        "Personal Documents": "Personal Document",
        "Educational Documents": "Educational Document",
        "Financial/Bank Documents": "Financial Document",
        "Affidavit Documents": "Affidavit Document",
        "Offer & CAS Documents": "Offer/CAS Document",
        "Payment Receipts/TT Copy": "Payment Receipt",
        "Previous Visa History": "Previous Visa History",
        "Visa Filed Document": "Visa Filed Document",
      };
      const marker = markers[selectedCategory];
      const finalDocName = marker && selectedCategory !== "Other Documents" ? `${docName} (${marker})` : docName;

      const formData = new FormData();
      formData.append("file", file);
      formData.append("documentName", finalDocName);
      formData.append("subject", subject);
      formData.append("message", message);
      formData.append("sendToCandidate", includeCandidateBcc ? "true" : "false");

      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/documents/upload-with-mail`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: formData
      });
      if (res.ok) {
        toast.success("Document uploaded & email sent!");
        onSuccess();
        onClose();
      } else {
        const err = await res.json();
        toast.error(err.msg || "Upload failed");
      }
    } catch (e) {
      toast.error("An error occurred");
    } finally {
      setSending(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
      <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-orange-500 to-red-500">
          <h3 className="font-black text-white text-sm uppercase tracking-tight">Add Documents</h3>
          <button onClick={onClose} className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/20 transition-all">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {/* Category Selector */}
          <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-2 border border-slate-100">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider shrink-0 bg-white border border-slate-200 px-2 py-1 rounded-lg">Category*</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="flex-1 text-xs font-bold text-slate-700 bg-transparent outline-none cursor-pointer"
            >
              {CATEGORIES.map(cat => (
                <option key={cat.name} value={cat.name}>{cat.name}</option>
              ))}
            </select>
          </div>

          {/* Dynamic ID Label */}
          <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-2.5 border border-slate-100">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider shrink-0 bg-white border border-slate-200 px-2 py-1 rounded-lg">
              {leadCode && leadCode.includes('-') ? `${leadCode.split('-')[0]} ID` : "ID"}
            </span>
            <span className="text-xs font-bold text-slate-700">{leadCode || leadId}</span>
          </div>

          {/* To + CC */}
          <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-2.5 border border-slate-100 flex-wrap">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider shrink-0 bg-white border border-slate-200 px-2 py-1 rounded-lg">To</span>
            <span className="text-xs font-bold text-slate-700 whitespace-nowrap">bluestoneocs@gmail.com, info@bluestoneocs.com, bluestonesoftwaredeveloper@gmail.com</span>

            <div className="w-px h-5 bg-slate-200 mx-1 hidden sm:block" />

            {/* Candidate BCC Toggle */}
            <div className="flex items-center gap-2 bg-white px-2 py-1 rounded-lg border border-slate-200">
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Candidate (BCC)</span>
              <button
                type="button"
                onClick={() => setIncludeCandidateBcc(!includeCandidateBcc)}
                className={`relative w-7 h-4 rounded-full transition-colors ${includeCandidateBcc ? 'bg-orange-500' : 'bg-slate-300'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform ${includeCandidateBcc ? 'translate-x-3' : 'translate-x-0'}`} />
              </button>
            </div>

            <div className="flex-1" />
          </div>

          {/* Subject */}
          <div className="flex items-center gap-3 rounded-xl px-4 py-2 border border-slate-200">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider shrink-0">Subject*</span>
            <input
              type="text"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="Additional Documents Uploaded"
              className="flex-1 text-xs font-medium outline-none text-slate-700 bg-transparent placeholder:text-slate-300"
            />
          </div>

          {/* Message Body */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-100 bg-slate-50 flex-wrap">
              {['B', 'I', 'U'].map(fmt => (
                <button key={fmt} type="button"
                  className="w-6 h-6 flex items-center justify-center text-xs font-black text-slate-600 hover:bg-slate-200 rounded transition-all">
                  {fmt}
                </button>
              ))}
              <div className="w-px h-4 bg-slate-200 mx-1" />
              <span className="text-[10px] text-slate-400">13</span>
              <span className="text-[10px] text-slate-400 ml-2">A</span>
            </div>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Type your message here..."
              rows={6}
              className="w-full px-4 py-3 text-xs text-slate-700 outline-none resize-none placeholder:text-slate-300 bg-white"
            />
          </div>

          {/* Attach File */}
          <label className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-dashed cursor-pointer transition-all ${file ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-slate-50 hover:border-orange-300 hover:bg-orange-50/30'
            }`}>
            <Paperclip size={16} className={file ? 'text-emerald-600' : 'text-slate-400'} />
            <span className={`text-xs font-bold flex-1 truncate ${file ? 'text-emerald-700' : 'text-slate-400'}`}>
              {file ? file.name : "Attach Files — PDF, JPG, PNG (Max 5MB)"}
            </span>
            {file && (
              <button type="button" onClick={(e) => { e.preventDefault(); setFile(null); }}
                className="text-rose-500 hover:text-rose-700 shrink-0">
                <X size={14} />
              </button>
            )}
            <input type="file" className="hidden" accept="application/pdf,image/*" onChange={handleFileChange} />
          </label>
        </div>

        {/* Footer Buttons */}
        <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-red-500 hover:bg-red-600 text-white transition-all shadow-sm"
          >
            Close
          </button>
          <button
            onClick={handleSend}
            disabled={sending || !file}
            className="px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-orange-500 hover:bg-orange-600 text-white transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

// ─── Candidate Photo Uploader with Crop ──────────────────────────────────────
const createImage = (url) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener('load', () => resolve(img));
    img.addEventListener('error', (err) => reject(err));
    img.setAttribute('crossOrigin', 'anonymous');
    img.src = url;
  });

async function getCroppedImg(imageSrc, pixelCrop) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.92);
  });
}

const CandidatePhotoUploader = ({ leadId }) => {
  const [photoUrl, setPhotoUrl] = useState(null);
  const [loadingPhoto, setLoadingPhoto] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [rawSrc, setRawSrc] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [showCropper, setShowCropper] = useState(false);
  const fileRef = useRef();

  useEffect(() => {
    setLoadingPhoto(true);
    fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/photo`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(r => r.json())
      .then(d => setPhotoUrl(d.photo_url ? `${API_BASE_URL_PORTAL}/${d.photo_url}` : null))
      .catch(() => { })
      .finally(() => setLoadingPhoto(false));
  }, [leadId]);

  const onFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Only JPEG, PNG, or WEBP images allowed');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { setRawSrc(reader.result); setShowCropper(true); setCrop({ x: 0, y: 0 }); setZoom(1); };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const onCropComplete = useCallback((_, pixels) => { setCroppedAreaPixels(pixels); }, []);

  const handleSave = async () => {
    if (!croppedAreaPixels) return;
    setUploading(true);
    try {
      const blob = await getCroppedImg(rawSrc, croppedAreaPixels);
      const formData = new FormData();
      formData.append('photo', blob, `photo_${leadId}.jpg`);
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/photo`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setPhotoUrl(`${API_BASE_URL_PORTAL}/${data.photo_url}?t=${Date.now()}`);
        setShowCropper(false);
        setRawSrc(null);
        toast.success('Photo uploaded!');
      } else {
        const err = await res.json();
        toast.error(err.error || 'Upload failed');
      }
    } catch { toast.error('Upload error'); }
    finally { setUploading(false); }
  };

  const handleRemove = async () => {
    if (!(await confirmToast('Remove candidate photo?', 'Remove'))) return;
    await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/photo`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    setPhotoUrl(null);
    toast.success('Photo removed');
  };

  return (
    <div className="w-full flex flex-col items-center gap-2">
      {/* Photo display */}
      <div className="relative group">
        <div className="w-24 h-24 rounded-full border-4 border-white shadow-lg overflow-hidden bg-slate-100 flex items-center justify-center">
          {loadingPhoto ? (
            <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
          ) : photoUrl ? (
            <img src={photoUrl} alt="Candidate" className="w-full h-full object-cover" />
          ) : (
            <User size={36} className="text-slate-300" />
          )}
        </div>
        {photoUrl && (
          <button
            onClick={handleRemove}
            className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
            title="Remove photo"
          >
            <X size={11} />
          </button>
        )}
      </div>

      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">Candidate Photo</p>

      <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-black text-white rounded-full text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all shadow-sm active:scale-95">
        <UploadCloud size={11} />
        {photoUrl ? 'Change' : 'Upload'}
        <input ref={fileRef} type="file" className="hidden" accept="image/jpeg,image/png,image/webp" onChange={onFileSelect} />
      </label>

      {showCropper && rawSrc && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/80 flex flex-col items-center justify-center p-4">
          <div className="bg-white rounded-2xl overflow-hidden shadow-2xl w-full max-w-sm">
            <div className="px-5 py-4 border-b flex items-center justify-between">
              <p className="font-black text-slate-800 text-sm uppercase tracking-tight">Crop Photo</p>
              <button onClick={() => { setShowCropper(false); setRawSrc(null); }} className="p-1 hover:bg-slate-100 rounded-full">
                <X size={16} className="text-slate-500" />
              </button>
            </div>
            <div className="relative" style={{ height: 300, background: '#111' }}>
              <Cropper
                image={rawSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className="px-5 py-3">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Zoom</label>
              <input
                type="range"
                min={1} max={3} step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-slate-900 mt-1"
              />
            </div>
            <div className="px-5 pb-5 flex justify-end gap-2">
              <button onClick={() => { setShowCropper(false); setRawSrc(null); }} className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={uploading}
                className="px-5 py-2 bg-slate-900 hover:bg-black text-white text-sm font-black rounded-xl shadow-md disabled:opacity-50 flex items-center gap-2 transition-all active:scale-95"
              >
                {uploading ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</> : 'Save Photo'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

const DocumentManager = ({ leadId, leadName, leadEmail, leadCode, isAdminTier, onStatsUpdate, isOverseas }) => {
  const [data, setData] = useState({ requirements: [], uploads: [] });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [previewFile, setPreviewFile] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [targetCategory, setTargetCategory] = useState("Personal Documents");
  const [selectedCategoryTab, setSelectedCategoryTab] = useState("All");
  const [collapsedCategories, setCollapsedCategories] = useState({});

  const toggleCategoryCollapse = (catName) => {
    setCollapsedCategories(prev => ({
      ...prev,
      [catName]: !prev[catName]
    }));
  };

  const fetchDocs = async () => {
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/document-requirements`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);

        // Calculate stats for percentage circle
        const total = json.requirements.length;
        const uploadedCount = json.requirements.filter(req =>
          json.uploads.some(u => u.requirement_id === req.id)
        ).length;
        const percentage = total > 0 ? (uploadedCount / total) * 100 : 0;

        if (onStatsUpdate) {
          onStatsUpdate({ total, uploaded: uploadedCount, percentage });
        }
      }
    } catch { toast.error("Failed to load documents"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchDocs(); }, [leadId]);

  const toggleChecklist = async (requirementId, docName) => {
    if (!(await confirmToast(`Update checklist for ${docName}?`, "Update"))) return;
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/documents/checklist`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ requirementId, documentName: docName })
      });
      if (res.ok) {
        toast.success("Checklist updated");
        fetchDocs();
      }
    } catch { toast.error("Error updating checklist"); }
  };

  const handleUpload = async (e, requirementId, docName) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!(await confirmToast(`Upload "${file.name}" as ${docName}?`, "Upload"))) return;

    // Client-side validation
    const maxSizeBytes = 5 * 1024 * 1024; // 5 MB
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

    if (file.size > maxSizeBytes) {
      toast.error("File size exceeds 5 MB limit");
      return;
    }

    if (!allowedTypes.includes(file.type)) {
      toast.error("Invalid file type. Only PDF and images are allowed.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("documentName", docName);
    if (requirementId) formData.append("requirementId", requirementId);

    setUploading(requirementId || docName);
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/documents/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: formData
      });
      if (res.ok) {
        toast.success("Uploaded successfully");
        fetchDocs();
      } else {
        const errorData = await res.json();
        toast.error(errorData.msg || "Upload failed");
      }
    } catch { toast.error("Error uploading file"); }
    finally { setUploading(null); }
  };

  const deleteDoc = async (docId) => {
    if (!(await confirmToast("Delete this document?", "Delete"))) return;
    try {
      const res = await fetch(`${API_BASE_URL_PORTAL}/api/leads/${leadId}/documents/${docId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      if (res.ok) {
        toast.success("Deleted");
        fetchDocs();
      }
    } catch { toast.error("Delete failed"); }
  };

  const allDocs = useMemo(() => [
    ...data.requirements.map(req => ({
      id: `req-${req.id}`,
      req,
      upload: data.uploads.find(u => u.requirement_id === req.id),
      onCheck: toggleChecklist,
      uploading: uploading === req.id
    })),
    ...data.uploads.filter(u => !u.requirement_id).map(u => ({
      id: `extra-${u.id}`,
      req: { document_name: u.document_name, is_mandatory: 0, level: 'Ad-hoc' },
      upload: u,
      onCheck: () => { },
      uploading: uploading === u.document_name
    }))
  ], [data.requirements, data.uploads, uploading]);

  const filteredDocs = useMemo(() => {
    return allDocs.filter(doc =>
      doc.req.document_name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [allDocs, searchTerm]);

  const activeDocs = useMemo(() => {
    const uploadedDocs = filteredDocs.filter(d => d.upload);
    const pendingDocs = filteredDocs.filter(d => !d.upload);
    return [...uploadedDocs, ...pendingDocs];
  }, [filteredDocs]);

  const docsByCategory = useMemo(() => {
    const grouped = {};
    CATEGORIES.forEach(cat => {
      grouped[cat.name] = [];
    });

    activeDocs.forEach(doc => {
      const cat = categorizeDocument(doc.req.document_name);
      if (!grouped[cat]) {
        grouped[cat] = [];
      }
      grouped[cat].push(doc);
    });

    return grouped;
  }, [activeDocs]);

  const activeCategoryObj = useMemo(() => {
    if (selectedCategoryTab === 'All') return null;
    return CATEGORIES.find(c => c.name === selectedCategoryTab) || null;
  }, [selectedCategoryTab]);

  const categoryStats = useMemo(() => {
    if (selectedCategoryTab === 'All') {
      const total = activeDocs.length;
      const uploaded = activeDocs.filter(d => d.upload).length;
      const pct = total > 0 ? Math.round((uploaded / total) * 100) : 0;
      return { total, uploaded, pct };
    }
    const docs = docsByCategory[selectedCategoryTab] || [];
    const total = docs.length;
    const uploaded = docs.filter(d => d.upload).length;
    const pct = total > 0 ? Math.round((uploaded / total) * 100) : 0;
    return { total, uploaded, pct };
  }, [selectedCategoryTab, activeDocs, docsByCategory]);

  const totalUploadedAll = useMemo(() => {
    return activeDocs.filter(d => d.upload).length;
  }, [activeDocs]);

  if (loading) return <div className="p-10 text-center text-xs text-slate-400 uppercase font-black tracking-widest animate-pulse">Checking checklist...</div>;

  return (
    <div className="p-4 pt-2">
      {/* MAIN SPLIT LAYOUT */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* LEFT PANEL: Category Navigation Tabs & Candidate Photo */}
        <div className="w-full lg:w-72 shrink-0 space-y-4 lg:sticky lg:top-4">
          {/* Left Side Tab Menus for Categorized Documents */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-2.5">
            <div className="px-3 pt-1.5 pb-2.5 flex items-center justify-between border-b border-slate-100 mb-1.5">
              <div className="flex items-center gap-1.5">
                <Layers size={13} className="text-slate-500" />
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Categories</span>
              </div>
              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                {totalUploadedAll} / {activeDocs.length}
              </span>
            </div>

            {/* Vertical Tab Navigation */}
            <div className="space-y-1">
              {/* All Documents Tab */}
              <button
                type="button"
                onClick={() => setSelectedCategoryTab('All')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer group ${
                  selectedCategoryTab === 'All'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border ${
                    selectedCategoryTab === 'All'
                      ? 'bg-white/10 border-white/20 text-white'
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}>
                    <Layers size={13} />
                  </div>
                  <span className="truncate">All Documents</span>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ml-2 ${
                  selectedCategoryTab === 'All'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}>
                  {activeDocs.length}
                </span>
              </button>

              {/* Each Category Tab */}
              {CATEGORIES.map(cat => {
                const docs = docsByCategory[cat.name] || [];
                const count = docs.length;
                const uploadedCount = docs.filter(d => d.upload).length;
                const isComplete = count > 0 && uploadedCount === count;
                const isSelected = selectedCategoryTab === cat.name;
                const Icon = cat.icon;

                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryTab(cat.name);
                      setTargetCategory(cat.name);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer group ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-white/10 border-white/20 text-white'
                          : cat.color
                      }`}>
                        <Icon size={13} />
                      </div>
                      <span className="truncate">{cat.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      {isComplete ? (
                        <span className={`flex items-center gap-1 text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                          isSelected
                            ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/30'
                            : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                        }`}>
                          <CheckCircle2 size={10} />
                          {count}
                        </span>
                      ) : (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-500'
                        }`}>
                          {uploadedCount}/{count}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Candidate Photo & Quick Upload Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col items-center text-center gap-4">
            <CandidatePhotoUploader leadId={leadId} />

            <div className="w-full border-t border-slate-100" />

            {/* Quick Upload Action */}
            <div className="w-full flex flex-col items-center gap-2">
              <div className="flex items-center gap-1.5 text-[9px] font-black text-slate-400 uppercase tracking-wider">
                <UploadCloud size={12} className="text-orange-500" />
                Documents <span className="text-red-500 font-bold">• Color Scan Only</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTargetCategory(selectedCategoryTab !== 'All' ? selectedCategoryTab : "Personal Documents");
                  setShowAddModal(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all shadow-xs active:scale-98"
              >
                <UploadCloud size={13} />
                Quick Upload
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Documents display for selected category tab */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          {/* Top Header Card */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 px-4 rounded-2xl border border-slate-200/90 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border shadow-xs ${
                selectedCategoryTab === 'All'
                  ? 'bg-slate-900 text-white border-slate-800'
                  : (activeCategoryObj?.color || 'bg-slate-100 text-slate-600 border-slate-200')
              }`}>
                {selectedCategoryTab === 'All' ? <Layers size={17} /> : (activeCategoryObj ? <activeCategoryObj.icon size={17} /> : <FileText size={17} />)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide truncate">
                    {selectedCategoryTab === 'All' ? 'All Documents' : selectedCategoryTab}
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {categoryStats.uploaded} / {categoryStats.total} Uploaded
                  </span>
                  {categoryStats.total > 0 && categoryStats.uploaded === categoryStats.total && (
                    <span className="flex items-center gap-1 text-[9px] font-black text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full uppercase tracking-wider">
                      <CheckCircle2 size={10} /> Complete
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
                  {selectedCategoryTab === 'All'
                    ? `Showing all categories • ${categoryStats.pct}% documents uploaded`
                    : `${categoryStats.pct}% of documents uploaded in this category`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="relative flex-1 sm:w-56">
                <input
                  type="text"
                  placeholder="Search documents..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 text-xs border border-slate-200 rounded-xl outline-none focus:border-slate-400 bg-slate-50/50 font-medium transition-all"
                />
                <Search className="absolute left-2.5 top-2 text-slate-400" size={13} />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                    title="Clear search"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setTargetCategory(selectedCategoryTab !== 'All' ? selectedCategoryTab : "Personal Documents");
                  setShowAddModal(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xs active:scale-95 shrink-0 cursor-pointer"
              >
                <Plus size={12} /> Add Document
              </button>
            </div>
          </div>

          {/* Document Content View */}
          {activeDocs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-14 flex flex-col items-center justify-center text-slate-300">
              <FolderOpen size={36} className="mb-2 text-slate-300" />
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                {searchTerm ? `No documents matching "${searchTerm}"` : "No Documents Found"}
              </p>
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="mt-3 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold rounded-lg transition-all"
                >
                  Clear Search
                </button>
              )}
            </div>
          ) : selectedCategoryTab === 'All' ? (
            /* Render all category cards */
            CATEGORIES.map(cat => {
              const docs = docsByCategory[cat.name] || [];
              if (docs.length === 0) return null;

              const uploadedCount = docs.filter(d => d.upload).length;
              const totalCount = docs.length;
              const isComplete = uploadedCount === totalCount && totalCount > 0;
              const Icon = cat.icon;
              const isCollapsed = collapsedCategories[cat.name];

              return (
                <div key={cat.name} className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden transition-all">
                  {/* Category Header */}
                  <div
                    onClick={() => toggleCategoryCollapse(cat.name)}
                    className={`px-4 py-3 border-b border-slate-100 flex items-center justify-between cursor-pointer select-none ${cat.headerBg || 'bg-slate-50/50'} hover:brightness-98 transition-all`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center border shadow-xs shrink-0 ${cat.color}`}>
                        <Icon size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide truncate">{cat.name}</h4>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cat.badgeBg || 'bg-slate-100 text-slate-600'}`}>
                            {uploadedCount} / {totalCount} Uploaded
                          </span>
                          {isComplete && (
                            <span className="flex items-center gap-1 text-[9px] font-black text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full uppercase tracking-wider">
                              <CheckCircle2 size={10} /> Complete
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTargetCategory(cat.name);
                          setShowAddModal(true);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-xs hover:border-slate-300 transition-all cursor-pointer"
                        title={`Add document to ${cat.name}`}
                      >
                        <Plus size={11} /> Add
                      </button>
                      <div className="p-1 text-slate-400 hover:text-slate-600 transition-colors">
                        {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                      </div>
                    </div>
                  </div>

                  {/* Document Rows */}
                  {!isCollapsed && (
                    <div className="divide-y divide-slate-100">
                      {docs.map(doc => (
                        <DocRow
                          key={doc.id}
                          req={doc.req}
                          upload={doc.upload}
                          onUpload={handleUpload}
                          onDelete={deleteDoc}
                          onCheck={doc.onCheck}
                          uploading={doc.uploading}
                          isAdminTier={isAdminTier}
                          onPreview={setPreviewFile}
                          isOverseas={isOverseas}
                          leadId={leadId}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            /* Render single selected category card */
            (() => {
              const docs = docsByCategory[selectedCategoryTab] || [];
              const cat = activeCategoryObj || {
                name: selectedCategoryTab,
                icon: FileText,
                color: "text-slate-600 bg-slate-50 border-slate-200",
                headerBg: "bg-slate-50/60",
                badgeBg: "bg-slate-100 text-slate-600"
              };
              const Icon = cat.icon;
              const uploadedCount = docs.filter(d => d.upload).length;
              const totalCount = docs.length;
              const isComplete = uploadedCount === totalCount && totalCount > 0;

              if (docs.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-14 flex flex-col items-center justify-center text-center">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3 border shadow-xs ${cat.color}`}>
                      <Icon size={24} />
                    </div>
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">
                      No {cat.name} Found
                    </h4>
                    <p className="text-[11px] text-slate-400 max-w-sm mt-1">
                      {searchTerm ? `No documents match "${searchTerm}" in this category.` : `No ${cat.name.toLowerCase()} have been added or required yet.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTargetCategory(cat.name);
                        setShowAddModal(true);
                      }}
                      className="mt-4 flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-black text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all shadow-sm cursor-pointer"
                    >
                      <Plus size={12} /> Add {cat.name}
                    </button>
                  </div>
                );
              }

              return (
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden transition-all">
                  {/* Category Header */}
                  <div className={`px-4 py-3 border-b border-slate-100 flex items-center justify-between ${cat.headerBg || 'bg-slate-50/50'}`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center border shadow-xs shrink-0 ${cat.color}`}>
                        <Icon size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide truncate">{cat.name}</h4>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cat.badgeBg || 'bg-slate-100 text-slate-600'}`}>
                            {uploadedCount} / {totalCount} Uploaded
                          </span>
                          {isComplete && (
                            <span className="flex items-center gap-1 text-[9px] font-black text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full uppercase tracking-wider">
                              <CheckCircle2 size={10} /> Complete
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setTargetCategory(cat.name);
                        setShowAddModal(true);
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-xs hover:border-slate-300 transition-all cursor-pointer"
                    >
                      <Plus size={11} /> Add
                    </button>
                  </div>

                  {/* Document Rows */}
                  <div className="divide-y divide-slate-100">
                    {docs.map(doc => (
                      <DocRow
                        key={doc.id}
                        req={doc.req}
                        upload={doc.upload}
                        onUpload={handleUpload}
                        onDelete={deleteDoc}
                        onCheck={doc.onCheck}
                        uploading={doc.uploading}
                        isAdminTier={isAdminTier}
                        onPreview={setPreviewFile}
                        isOverseas={isOverseas}
                        leadId={leadId}
                      />
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </div>

      {previewFile && (
        <FilePreviewModal
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}

      {showAddModal && (
        <AddDocumentsModal
          category={targetCategory}
          leadId={leadId}
          leadName={leadName}
          leadEmail={leadEmail}
          leadCode={leadCode}
          onClose={() => setShowAddModal(false)}
          onSuccess={fetchDocs}
        />
      )}
    </div>
  );
};

export default LeadDetails;
