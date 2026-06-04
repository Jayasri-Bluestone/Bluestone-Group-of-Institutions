import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { RefreshCcw, ChevronUp, Plus, ChevronDown, MessageSquare, User, PenTool, CreditCard, ChevronRight, Mail, FileText, UploadCloud, CheckCircle2, XCircle, Clock, Eye, Trash2, Download, X, GraduationCap, Award, History, FolderOpen, Send } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import LoadingScreen from "../Layout/LoadingScreen";
import { formatToLocalDateTime, parseAsIST } from "../../../utils/timeUtils";
import { API_BASE_URL_PORTAL } from "../../../apiConfig";
import { confirmToast } from "../../../utils/toastConfirm";
import Pagination from "../Layout/Pagination";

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
  const [paymentDraft, setPaymentDraft] = useState({
    payment_status: "Unpaid",
    total_fees: 0,
    paid_amount: 0,
    extra_financials: {
      overseas_milestones: {
        registration_fee: { amount: 0, status: "Pending payment", paid: 0 },
        after_offer: { amount: 0, status: "Pending payment", paid: 0 },
        before_visa: { amount: 0, status: "Pending payment", paid: 0 },
      },
      university_fees: {
        tution_fee: { allotted: 0, maintained: 0, status: "Pending payment", paid: 0 },
        living_cost: { allotted: 0, maintained: 0, status: "Pending payment", paid: 0 },
        accommodation: { allotted: 0, maintained: 0, status: "Pending payment", paid: 0 },
      }
    }
  });
  const [remarkMessages, setRemarkMessages] = useState([]);
  const [domainStaff, setDomainStaff] = useState([]);
  const [showAddMessage, setShowAddMessage] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [showAllMessages, setShowAllMessages] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [managedEmails, setManagedEmails] = useState([]);
  const [agentEmails, setAgentEmails] = useState([]);
  
  // Visibility States
  // Visibility States (Accordion Layout)
  const [expandedSection, setExpandedSection] = useState('message'); // 'message', 'profile', 'remarks', 'payments' or null
  const [docStats, setDocStats] = useState({ total: 0, uploaded: 0, percentage: 0 });


  const AUTO_REFRESH_MS = 300000; // Updated from 30s to 5m to prevent DB exhaust
  const recipientPrefKey = `remark_default_recipients_${user?.id || "guest"}`;

  const canEditPayments = isAdminTier || getTier(user) === "STAFF";
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [messageDraft, setMessageDraft] = useState({
    ref_id: "",
    subject: "",
    description: "",
    attachmentType: "",
    includeCandidateBCC: false,
    recipientUserIds: [],
    systemRecipientIds: [],
    agentRecipientIds: [],
    primarySystemEmailId: ""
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
      setRemarkMessages(Array.isArray(json) ? json : []);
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

      setRemarksDraft(json.remarks || "");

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
            paid: Number(extraFin?.university_fees?.accommodation?.paid ?? 0)
          },
        }
      };

      setPaymentDraft({
        payment_status: initialPayStatus,
        total_fees: json.total_fees ?? 0,
        paid_amount: json.paid_amount ?? 0,
        extra_financials: finalExtra,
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

  const handleMilestoneChange = (milestoneKey, fieldKey, value) => {
    setPaymentDraft(prev => {
      const extra = { ...prev.extra_financials };
      const milestone = { ...extra.overseas_milestones[milestoneKey] };
      
      if (fieldKey === 'amount' || fieldKey === 'paid') {
        milestone[fieldKey] = Number(value) || 0;
      } else {
        milestone[fieldKey] = value;
      }
      
      extra.overseas_milestones[milestoneKey] = milestone;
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
        send_mail: sendMail
      };

      const res = await fetch(endpoint, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        toast.error(json.msg || json.error || "Save/Send failed", { id: tid, duration: 4000 });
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
        attachmentType: ""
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
      attachmentType: message.attachment_type || ""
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

  const SectionHeader = ({ title, id, currentExpanded, setExpanded, icon: Icon, color = "text-slate-400", rightElement }) => {
    const isExpanded = currentExpanded === id;
    return (
        <button 
            className={`w-full flex items-center justify-between p-5 text-left transition-all duration-300 border-none outline-none group
              ${isExpanded ? "bg-slate-50/80" : "bg-white hover:bg-slate-50/50"}
            `}
            onClick={() => setExpanded(isExpanded ? null : id)}
        >
            <div className="flex items-center gap-4">
                <div className={`p-2.5 rounded-xl transition-all duration-300 ${isExpanded ? `bg-white shadow-sm ${color}` : "bg-slate-50 text-slate-400 group-hover:bg-white group-hover:shadow-sm"}`}>
                    <Icon size={20} strokeWidth={isExpanded ? 2.5 : 2} />
                </div>
                <div>
                    <h3 className={`text-base transition-all duration-300 ${isExpanded ? "font-bold text-slate-900" : "font-semibold text-slate-600 tracking-tight"}`}>
                        {title}
                    </h3>
                </div>
            </div>
            <div className="flex items-center gap-4">
                {rightElement}
                <div className={`transition-all duration-500 rounded-full p-1 ${isExpanded ? "bg-slate-200/50 text-slate-900 rotate-180" : "bg-transparent text-slate-300 group-hover:text-slate-400"}`}>
                    <ChevronDown size={20} />
                </div>
            </div>
        </button>
    );
  };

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

      {/* 2. Unified Accordion List (FAQ Style) */}
      <div className="bg-white rounded-2xl border border-slate-200 uppercase overflow-hidden shadow-sm divide-y divide-slate-100">
        
        {/* Section: Message Log */}
        <div className="overflow-hidden uppercase">
          <SectionHeader 
              title="Update Remarks & Send Mail" 
              id="message"
              currentExpanded={expandedSection}
              setExpanded={setExpandedSection}
              icon={MessageSquare}
              color="text-blue-600"
          />
          <AnimatePresence>
            {expandedSection === 'message' && (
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
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {remarkMessages.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400 font-bold uppercase tracking-widest">No messages logged yet</td>
                    </tr>
                  ) : (
                    visibleMessages.map((m) => (
                      <tr key={m.id} className="border-t border-slate-100 align-top hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-bold text-slate-700">{lead.lead_code || m.ref_id || lead.id}</td>
                        <td className="p-3 font-semibold text-slate-700 whitespace-normal break-words">{m.subject}</td>
                        <td className="p-3 text-slate-600 whitespace-pre-wrap leading-relaxed">{m.description}</td>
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
                        <td className="p-3 text-right space-x-1 whitespace-nowrap">
                          <button
                            onClick={() => startEditMessage(m)}
                            className="px-2 py-1 text-[9px] font-black rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 transition-colors uppercase"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteMessage(m.id)}
                            className="px-2 py-1 text-[9px] font-black rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200 transition-colors uppercase"
                          >
                            Del
                          </button>
                          <button
                            onClick={() => openHistory(m.id)}
                            className="px-2 py-1 text-[9px] font-black rounded-lg bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors uppercase"
                          >
                            History
                          </button>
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

            {!!lead.remarks?.trim() && (
              <button
                onClick={() => setShowAddMessage((prev) => !prev)}
                className={`w-full py-2.5 text-[10px] font-black rounded-xl transition-all uppercase tracking-widest
                  ${showAddMessage ? "bg-slate-800 text-white shadow-inner" : "bg-emerald-600 text-white shadow-lg shadow-emerald-100 hover:bg-emerald-700"}
                `}
              >
                {showAddMessage ? "× Close Message Composer" : "+ Compose & Send Message"}
              </button>
            )}

            {showAddMessage && (
              <div className="space-y-4 border border-slate-200 rounded-xl p-5 bg-slate-50 animate-in zoom-in-95 duration-300">
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">
                  {editingMessageId ? "Edit Message Console" : "New Message Console"}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Ref ID</label>
                    <input value={messageDraft.ref_id} disabled className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs bg-slate-100 text-slate-500 font-bold" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Subject</label>
                    <input
                      value={messageDraft.subject}
                      onChange={(e) => setMessageDraft((prev) => ({ ...prev, subject: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-2 ring-blue-500/20 outline-none transition-all"
                      placeholder="Enter subject..."
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 ml-1">Recipient (Primary)</label>
                    <input 
                      value={
                        messageDraft.primarySystemEmailId 
                          ? (managedEmails.find(m => String(m.id) === String(messageDraft.primarySystemEmailId))?.email || 
                             agentEmails.find(a => String(a.id) === String(messageDraft.primarySystemEmailId))?.email || 
                             "Custom Recipient")
                          : (isAgent ? (agentEmails[0]?.email || "Company Recipient") : "bluestoneocs@gmail.com")
                      } 
                      disabled 
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs bg-slate-100 text-slate-500 font-bold" 
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                    <button
                        type="button"
                        onClick={() => setMessageDraft(prev => ({ ...prev, includeCandidateBCC: !prev.includeCandidateBCC }))}
                        className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${messageDraft.includeCandidateBCC ? "bg-blue-500" : "bg-slate-200"}`}
                    >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${messageDraft.includeCandidateBCC ? "translate-x-5" : "translate-x-1"}`} />
                    </button>
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black uppercase text-slate-700">BCC Candidate</span>
                        <span className="text-[9px] font-medium text-slate-400 lowercase">{lead.email || "No email available"}</span>
                    </div>
                </div>
                
                <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Description</label>
                    <textarea
                        value={messageDraft.description}
                        onChange={(e) => setMessageDraft((prev) => ({ ...prev, description: e.target.value }))}
                        className="w-full min-h-[120px] border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 ring-blue-500/20 outline-none transition-all"
                        placeholder="Write your message detail here..."
                    />
                </div>

                <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <p className="text-[9px] font-black uppercase text-slate-400 mb-2 ml-1">File Attachment</p>
                    <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                            setMessageDraft((prev) => ({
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
                    {messageDraft.attachment && (
                        <p className="text-[9px] text-red-600 mt-2 font-black uppercase tracking-widest bg-emerald-50 px-2 py-1 rounded inline-block">
                        ✓ ATTACHED: {messageDraft.attachmentName}
                        </p>
                    )}
                </div>
                             {!isAgent && (
                  <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-sm">
                    <p className="bg-rose-50 p-2 text-[9px] font-black text-rose-600 uppercase tracking-widest border-b border-rose-100 flex items-center gap-2">
                        <Mail size={10} /> Recipient List (Auto-includes bluestoneocs)
                    </p>
                    <div className="p-3 space-y-4">
                        {/* Default Hardcoded Recipient */}
                        <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-100">
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-[10px]">B</div>
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-black text-slate-700 uppercase">Bluestone OCS (Default)</span>
                                    <span className="text-[8px] font-medium text-slate-400">bluestoneocs@gmail.com</span>
                                </div>
                            </div>
                            <CheckCircle2 size={14} className="text-emerald-500" />
                        </div>

                        {/* Managed System Emails */}
                        {managedEmails.length > 0 && (
                            <div className="space-y-2">
                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter ml-1">System Recipients</p>
                                <div className="grid grid-cols-1 gap-2">
                                    {managedEmails.map(email => (
                                        <button
                                            key={email.id}
                                            type="button"
                                            onClick={() => toggleSystemRecipient(email.id)}
                                            className={`flex items-center justify-between p-2 rounded-lg border transition-all ${
                                                (messageDraft.systemRecipientIds || []).includes(email.id)
                                                    ? "bg-blue-50 border-blue-200"
                                                    : "bg-white border-slate-100 hover:border-slate-200"
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 text-left">
                                                <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                                                    (messageDraft.systemRecipientIds || []).includes(email.id) ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-400"
                                                }`}>
                                                    {email.email_address?.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-[9px] font-black text-slate-700 uppercase">{email.label || "System"}</span>
                                                    <span className="text-[8px] font-medium text-slate-400">{email.email_address}</span>
                                                </div>
                                            </div>
                                            {(messageDraft.systemRecipientIds || []).includes(email.id) ? (
                                                <CheckCircle2 size={14} className="text-blue-500" />
                                            ) : (
                                                <div className="w-3.5 h-3.5 rounded-full border border-slate-300" />
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Agent Specific Emails */}
                        {agentEmails.length > 0 && (
                            <div className="space-y-2">
                                <p className="text-[8px] font-black text-orange-400 uppercase tracking-tighter ml-1">Company Recipients</p>
                                <div className="grid grid-cols-1 gap-2">
                                    {agentEmails.map(email => (
                                        <button
                                            key={email.id}
                                            type="button"
                                            onClick={() => {
                                                toggleAgentRecipient(email.id);
                                            }}
                                            className={`flex items-center justify-between p-2 rounded-lg border transition-all ${
                                                (messageDraft.agentRecipientIds || []).includes(email.id)
                                                    ? "bg-orange-50 border-orange-200"
                                                    : "bg-white border-slate-100 hover:border-slate-200"
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 text-left">
                                                <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                                                    (messageDraft.agentRecipientIds || []).includes(email.id) ? "bg-orange-100 text-orange-600" : "bg-slate-100 text-slate-400"
                                                }`}>
                                                    {email.email?.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-[9px] font-black text-slate-700 uppercase">Agent Contact</span>
                                                    <span className="text-[8px] font-medium text-slate-400">{email.email}</span>
                                                </div>
                                            </div>
                                            {(messageDraft.agentRecipientIds || []).includes(email.id) ? (
                                                <CheckCircle2 size={14} className="text-orange-500" />
                                            ) : (
                                                <div className="w-3.5 h-3.5 rounded-full border border-slate-300" />
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                        <select
                            className="w-full p-2.5 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 bg-slate-50 focus:ring-4 ring-rose-500/5 outline-none transition-all cursor-pointer"
                            value={messageDraft.primarySystemEmailId}
                            onChange={(e) => setMessageDraft(prev => ({ ...prev, primarySystemEmailId: e.target.value }))}
                        >
                            <option value="">{isAgent ? "Default Company Recipient" : "Default (bluestoneocs@gmail.com)"}</option>
                            {managedEmails.map(m => (
                                <option key={`sys-${m.id}`} value={m.id}>{m.label} ({m.email})</option>
                            ))}
                        </select>
                        <p className="text-[9px] text-slate-400 mt-2 ml-1 font-medium italic">* Selected ID will be set as the main 'To' recipient</p>
                    </div>
                  </div>
                )}

                {!isAgent && managedEmails.length > 0 && (
                    <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-sm">
                        <p className="bg-slate-50 p-2 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200 flex items-center gap-2">
                            <Plus size={10} /> Add Additional System CCs
                        </p>
                        <div className="p-2 flex flex-wrap gap-2">
                            {managedEmails
                                .filter(m => String(m.id) !== String(messageDraft.primarySystemEmailId))
                                .map(m => (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => toggleSystemRecipient(m.id)}
                                    className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase transition-all flex items-center gap-2 border ${
                                        (messageDraft.systemRecipientIds || []).includes(m.id)
                                        ? "bg-slate-800 border-slate-800 text-white shadow-md shadow-slate-200"
                                        : "bg-white border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-600"
                                    }`}
                                >
                                    {m.label} {(messageDraft.systemRecipientIds || []).includes(m.id) && "✓"}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-sm">
                    <p className="bg-slate-50 p-2 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Recipient Selection (Staff/Admins CC)</p>
                    <table className="w-full text-[10px]">
                        <tbody>
                        {domainStaff.length === 0 ? (
                            <tr><td className="p-4 text-center text-slate-400 uppercase font-bold">No domain staff linked</td></tr>
                        ) : (
                            domainStaff.map((s) => (
                            <tr key={s.id} className="border-t border-slate-50 hover:bg-slate-50/50 transition-colors">
                                <td className="p-2 text-center w-12">
                                <button
                                    type="button"
                                    onClick={() => toggleRecipient(s.id)}
                                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${messageDraft.recipientUserIds.includes(Number(s.id)) ? "bg-emerald-500" : "bg-slate-200"}`}
                                >
                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${messageDraft.recipientUserIds.includes(Number(s.id)) ? "translate-x-5" : "translate-x-1"}`} />
                                </button>
                                </td>
                                <td className="p-2 font-bold text-slate-700">{s.name}</td>
                                <td className="p-2 text-slate-500">{s.role}</td>
                                <td className="p-2 text-slate-400 italic font-medium lowercase">{s.email || "-"}</td>
                                <td className="p-2 text-slate-500">{s.domain || "-"}</td>
                            </tr>
                            ))
                        )}
                        </tbody>
                    </table>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => saveAndSendMessage(true)}
                    disabled={isSendingMessage}
                    className={`flex-1 py-3 text-[10px] font-black rounded-xl text-white transition-all shadow-lg
                      ${isSendingMessage ? "bg-slate-400" : "bg-blue-600 hover:bg-blue-700 shadow-blue-100 hover:-translate-y-0.5"}
                    `}
                  >
                    {isSendingMessage ? "PROCESSING..." : editingMessageId ? "UPDATE & RE-SEND MAIL" : "SAVE & SEND MAIL"}
                  </button>
                  {editingMessageId && (
                    <button
                      onClick={() => saveAndSendMessage(false)}
                      disabled={isSendingMessage}
                      className="flex-1 py-3 text-[10px] font-black rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-50 hover:-translate-y-0.5 transition-all"
                    >
                      SAVE CHANGES (LOCAL)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>

        {/* Section: Candidate Profile */}
        <div className="overflow-hidden">
          <SectionHeader 
            title="Candidate Profile Details" 
            id="profile"
            currentExpanded={expandedSection}
            setExpanded={setExpandedSection}
            icon={User} 
            color="text-red-600"
          />
          <AnimatePresence>
            {expandedSection === 'profile' && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="p-6 pt-1 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
                  <InfoRow label="Name" value={lead.student_name || "N/A"} />
                  <InfoRow label="Phone" value={lead.phone || "N/A"} />
                  <InfoRow label="Email" value={lead.email || "N/A"} />
                  <InfoRow label="Domain" value={lead.domain || "N/A"} />
                  <InfoRow label="Interest" value={lead.interested_in || "General Enquiry"} />
                  <InfoRow label="Source" value={lead.source || "N/A"} />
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Section: Remarks */}
        <div className="overflow-hidden">
          <SectionHeader 
            title="Initial Remarks" 
            id="remarks"
            currentExpanded={expandedSection}
            setExpanded={setExpandedSection}
            icon={PenTool} 
            color="text-red-600"
          />
          <AnimatePresence>
            {expandedSection === 'remarks' && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="p-8 pt-2 space-y-5">
                  <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest mb-1">Finalized System Remarks</p>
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Section: Payments */}
        <div className="overflow-hidden border-b-0!">
          <SectionHeader 
            title="Enrollment & Financial Details" 
            id="payments"
            currentExpanded={expandedSection}
            setExpanded={setExpandedSection}
            icon={CreditCard} 
            color="text-red-600"
          />
          <AnimatePresence>
            {expandedSection === 'payments' && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="p-8 pt-2 space-y-6">
                  <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Fee Tracking Console</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
                              <option value="Partial refund">PARTIAL REFUND</option>
                              <option value="Fully refund">FULLY REFUND</option>
                              <option value="No refund">NO REFUND</option>
                              <option value="Refund pending">REFUND PENDING</option>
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

                  {/* If lead is in the Overseas domain, show the premium milestone and university tables */}
                  {lead?.domain?.toLowerCase() === "overseas" && (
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
                                <th className="py-3 px-4 rounded-l-xl w-1/4">Milestone</th>
                                <th className="py-3 px-2 w-1/5">Amount</th>
                                <th className="py-3 px-2 w-1/5">Payment Status</th>
                                <th className="py-3 px-2 w-1/5">Amount Paid</th>
                                <th className="py-3 px-4 text-right rounded-r-xl w-1/5">Balance</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {[
                                { key: "registration_fee", label: "Registration Fee" },
                                { key: "after_offer", label: "After Offer" },
                                { key: "before_visa", label: "Before Visa" }
                              ].map(({ key, label }) => {
                                const m = paymentDraft.extra_financials?.overseas_milestones?.[key] || { amount: 0, status: "Unpaid", paid: 0 };
                                const balance = Math.max(0, (m.amount || 0) - (m.paid || 0));
                                return (
                                  <tr key={key} className="hover:bg-slate-100/30 transition-colors">
                                    <td className="py-4 px-4 pr-2">
                                      <div className="flex items-center gap-3">
                                        <span className="w-1.5 h-6 rounded-full bg-rose-500 shadow-sm shadow-rose-200"></span>
                                        <span className="font-extrabold text-slate-800 tracking-tight uppercase text-xs">
                                          {label}
                                        </span>
                                      </div>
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
                                        className={`w-full border rounded-xl px-3 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-rose-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                      >
                                        <option value="Advance payment">ADVANCE PAYMENT</option>
                                        <option value="Partial Payment">PARTIAL PAYMENT</option>
                                        <option value="Full payment">FULL PAYMENT</option>
                                        <option value="No Fee">NO FEE</option>
                                        <option value="Pending payment">PENDING PAYMENT</option>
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
                              })}
                            </tbody>
                          </table>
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
                                <th className="py-3 px-4 rounded-l-xl w-1/5">Fee Type</th>
                                <th className="py-3 px-2 w-1/6">Allotted Value</th>
                                <th className="py-3 px-2 w-1/6">Maintained Value</th>
                                <th className="py-3 px-2 w-1/6">Payment Status</th>
                                <th className="py-3 px-2 w-1/6">Amount Paid</th>
                                <th className="py-3 px-4 text-right rounded-r-xl w-1/6">Balance</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {[
                                { key: "tution_fee", label: "Tuition Fee" },
                                { key: "living_cost", label: "Living Cost" },
                                { key: "accommodation", label: "Accommodation" }
                              ].map(({ key, label }) => {
                                const f = paymentDraft.extra_financials?.university_fees?.[key] || { allotted: 0, maintained: 0, status: "Unpaid", paid: 0 };
                                const balance = Math.max(0, (f.allotted || 0) - (f.paid || 0));
                                return (
                                  <tr key={key} className="hover:bg-slate-100/30 transition-colors">
                                    <td className="py-4 px-4 pr-2">
                                      <div className="flex items-center gap-3">
                                        <span className="w-1.5 h-6 rounded-full bg-amber-500 shadow-sm shadow-amber-200"></span>
                                        <span className="font-extrabold text-slate-800 tracking-tight uppercase text-xs">
                                          {label}
                                        </span>
                                      </div>
                                    </td>
                                    <td className="py-2 px-2 pr-3">
                                      <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        disabled={!canEditPayments}
                                        value={f.allotted || ""}
                                        onChange={(e) => handleUniversityFeeChange(key, "allotted", e.target.value)}
                                        className={`w-full border rounded-xl px-3 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-rose-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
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
                                        className={`w-full border rounded-xl px-3 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-rose-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                        placeholder="0.00"
                                      />
                                    </td>
                                    <td className="py-2 px-2 pr-3">
                                      <select
                                        disabled={!canEditPayments}
                                        value={f.status || "Pending payment"}
                                        onChange={(e) => handleUniversityFeeChange(key, "status", e.target.value)}
                                        className={`w-full border rounded-xl px-3 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-rose-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                      >
                                        <option value="Advance payment">ADVANCE PAYMENT</option>
                                        <option value="Partial Payment">PARTIAL PAYMENT</option>
                                        <option value="Full payment">FULL PAYMENT</option>
                                        <option value="No Fee">NO FEE</option>
                                        <option value="Pending payment">PENDING PAYMENT</option>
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
                                        className={`w-full border rounded-xl px-3 py-2.5 text-xs font-bold shadow-sm transition-all ${canEditPayments ? "bg-white border-slate-200 hover:border-slate-300 outline-none focus:ring-2 ring-rose-500/10" : "bg-slate-100 text-slate-500 cursor-not-allowed border-transparent"}`}
                                        placeholder="0.00"
                                      />
                                    </td>
                                    <td className="py-4 px-4 text-right font-black text-rose-600 tabular-nums text-xs">
                                      {balance.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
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
          <SectionHeader 
            title="Candidate Document Management" 
            id="documents"
            currentExpanded={expandedSection}
            setExpanded={setExpandedSection}
            icon={FileText} 
            color="text-emerald-600"
            rightElement={docStats.total > 0 && <DocPercentageCircle percentage={docStats.percentage} />}
          />
          <AnimatePresence>
            {expandedSection === 'documents' && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <DocumentManager 
                  leadId={leadId} 
                  isAdminTier={isAdminTier} 
                  onStatsUpdate={setDocStats} 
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
                               <p className="text-slate-600 whitespace-pre-wrap leading-relaxed">{h.description}</p>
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
    </div>
  );
};

const InfoRow = ({ label, value }) => (
  <div className="p-2 border border-slate-50 rounded-lg hover:bg-slate-50 transition-colors">
    <p className="text-[8px] font-black uppercase text-slate-400 mb-0.5 tracking-tighter">{label}</p>
    <p className="text-xs font-bold text-slate-700 truncate" title={value}>{value}</p>
  </div>
);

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

const DocRow = ({ req, upload, onUpload, onDelete, onCheck, uploading, isAdminTier, onPreview }) => {
  const statusColors = {
    'Pending': 'bg-slate-100 text-slate-500',
    'Collected': 'bg-amber-100 text-amber-600',
    'Uploaded': 'bg-blue-100 text-blue-600',
    'Verified': 'bg-emerald-100 text-emerald-600',
    'Rejected': 'bg-rose-100 text-rose-600'
  };

  const handleDownload = async (path, filename) => {
    try {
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

  return (
    <tr className="border-t border-slate-100 hover:bg-slate-50/50 transition-colors">
      <td className="py-2 pl-6 pr-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${upload ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>
            <FileText size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <p 
              className={`text-xs font-bold truncate ${upload ? 'text-emerald-600 hover:underline cursor-pointer' : 'text-slate-700'}`}
              onClick={() => upload && window.open(`${API_BASE_URL_PORTAL}/${upload.file_path}`, '_blank')}
            >
              {cleanDocumentName(req.document_name)}
            </p>
            <p className="text-[9px] text-slate-400 uppercase tracking-tighter font-bold">{req.level} Requirement</p>
          </div>
        </div>
      </td>
      <td className="py-2 px-4 text-center">
        {req.id && (
          <input 
            type="checkbox"
            checked={!!upload}
            onChange={() => !uploading && onCheck(req.id, req.document_name)}
            className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer transition-all hover:scale-110"
            title="Mark as Received/Collected"
            disabled={uploading || (upload && upload.status !== 'Collected')}
          />
        )}
      </td>
      <td className="py-2 px-4">
        {req.is_mandatory ? (
          <span className="text-[8px] font-black uppercase bg-rose-50 text-rose-500 px-1.5 py-0.5 rounded border border-rose-100">Mandatory</span>
        ) : (
          <span className="text-[8px] font-black uppercase bg-slate-50 text-slate-400 px-1.5 py-0.5 rounded border border-slate-100">Optional</span>
        )}
      </td>
      <td className="py-2 px-4">
        <div className={`inline-flex px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${statusColors[upload?.status === 'Collected' ? 'Pending' : (upload?.status || 'Pending')]}`}>
          {upload?.status === 'Collected' ? 'Pending' : (upload?.status || 'Pending')}
        </div>
      </td>
      <td className="py-2 pr-6 pl-4 text-right">
        <div className="flex items-center justify-end gap-1.5">
          {upload && (
            <>
              <button 
                onClick={() => onPreview({ url: `${API_BASE_URL_PORTAL}/${upload.file_path}`, name: cleanDocumentName(upload.document_name), type: upload.file_path.split('.').pop() })}
                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                title="View"
              >
                <Eye size={14} />
              </button>
              <button 
                onClick={() => handleDownload(upload.file_path, cleanDocumentName(upload.document_name))}
                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                title="Download"
              >
                <Download size={14} />
              </button>
              <button 
                onClick={() => onDelete(upload.id)}
                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                title="Remove"
              >
                <Trash2 size={14} />
              </button>
            </>
          )}

          <label className={`flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-[9px] font-black uppercase tracking-widest cursor-pointer transition-all ${uploading ? 'bg-slate-100 text-slate-400' : 'bg-slate-800 text-white hover:bg-black shadow-sm'}`}>
            <UploadCloud size={12} />
            {uploading ? 'UP...' : (upload ? 'Update' : 'Upload')}
            <input 
              type="file" 
              className="hidden" 
              disabled={uploading} 
              accept="application/pdf,image/*" 
              onChange={(e) => onUpload(e, req.id, req.document_name)} 
            />
          </label>
        </div>
      </td>
    </tr>
  );
};

const cleanDocumentName = (docName) => {
  return String(docName || "").replace(/\s*\((personal id|educational document|financial document|affidavit document|offer\/cas document|payment receipt|previous visa history|visa filed document)\)/i, "");
};

const categorizeDocument = (docName) => {
  const name = String(docName || "").toLowerCase();
  
  // 1. Explicit Category Marker Check (100% reliable for custom uploads)
  if (name.includes("(personal id)")) return "Personal ID";
  if (name.includes("(educational document)")) return "Educational Documents";
  if (name.includes("(financial document)")) return "Financial/Bank Documents";
  if (name.includes("(affidavit document)")) return "Affidavit Documents";
  if (name.includes("(offer/cas document)")) return "Offer & CAS Documents";
  if (name.includes("(payment receipt)")) return "Payment Receipts/TT Copy";
  if (name.includes("(previous visa history)")) return "Previous Visa History";
  if (name.includes("(visa filed document)")) return "Visa Filed Document";

  // 2. Keyword-based Match Check (for predefined requirements)
  if (name.includes("passport") || name.includes("pan") || name.includes("aadhaar") || name.includes("national id") || name.includes("citizenship") || name.includes("license") || name.includes("birth certificate") || name.includes("personal id") || name.includes("aadhar") || name.includes("nid")) {
    return "Personal ID";
  }
  if (name.includes("marklist") || name.includes("marksheet") || name.includes("transcript") || name.includes("degree") || name.includes("diploma") || name.includes("10th") || name.includes("12th") || name.includes("hsc") || name.includes("sslc") || name.includes("graduation") || name.includes("educational") || name.includes("certificate") || name.includes("academic") || name.includes("ielts") || name.includes("toefl") || name.includes("pte") || name.includes("english test") || name.includes("school") || name.includes("college") || name.includes("lor") || name.includes("recommendation") || name.includes("sop") || name.includes("statement of purpose") || name.includes("resume") || name.includes("cv")) {
    return "Educational Documents";
  }
  if (name.includes("bank") || name.includes("statement") || name.includes("financial") || name.includes("loan") || name.includes("solvency") || name.includes("fd") || name.includes("fixed deposit") || name.includes("sponsor") || name.includes("tax") || name.includes("itr") || name.includes("funds") || name.includes("income")) {
    return "Financial/Bank Documents";
  }
  if (name.includes("affidavit") || name.includes("stamp") || name.includes("declaration") || name.includes("undertaking") || name.includes("gap")) {
    return "Affidavit Documents";
  }
  if (name.includes("offer") || name.includes("cas") || name.includes("coe") || name.includes("admission") || name.includes("i-20") || name.includes("i20") || name.includes("acceptance")) {
    return "Offer & CAS Documents";
  }
  if (name.includes("receipt") || name.includes("tt copy") || name.includes("payment") || name.includes("transaction") || name.includes("invoice") || name.includes("fees paid") || name.includes("fee receipt") || name.includes("telegraphic")) {
    return "Payment Receipts/TT Copy";
  }
  if (name.includes("previous visa") || name.includes("visa copy") || name.includes("refusal") || name.includes("travel history") || name.includes("passport stamps") || name.includes("immigration history")) {
    return "Previous Visa History";
  }
  if (name.includes("visa application") || name.includes("visa file") || name.includes("vaf") || name.includes("appointment") || name.includes("biometric") || name.includes("filed") || name.includes("visa form") || name.includes("visa submission")) {
    return "Visa Filed Document";
  }
  
  return "Other Documents";
};

const CATEGORIES = [
  { name: "Personal ID", icon: User, color: "text-rose-600 bg-rose-50 border-rose-100" },
  { name: "Educational Documents", icon: GraduationCap, color: "text-indigo-600 bg-indigo-50 border-indigo-100" },
  { name: "Financial/Bank Documents", icon: CreditCard, color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  { name: "Affidavit Documents", icon: PenTool, color: "text-amber-600 bg-amber-50 border-amber-100" },
  { name: "Offer & CAS Documents", icon: Award, color: "text-sky-600 bg-sky-50 border-sky-100" },
  { name: "Payment Receipts/TT Copy", icon: FileText, color: "text-teal-600 bg-teal-50 border-teal-100" },
  { name: "Previous Visa History", icon: History, color: "text-violet-600 bg-violet-50 border-violet-100" },
  { name: "Visa Filed Document", icon: Send, color: "text-cyan-600 bg-cyan-50 border-cyan-100" },
  { name: "Other Documents", icon: FolderOpen, color: "text-slate-600 bg-slate-50 border-slate-100" }
];

const CustomUploadModal = ({ category, onClose, onUpload }) => {
  const [name, setName] = useState("");
  const [file, setFile] = useState(null);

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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !file) return;
    onUpload(file, name.trim());
    onClose();
  };
  
  return createPortal(
    <div className="fixed inset-0 backdrop-blur-sm bg-black/40 flex items-center justify-center z-[10000] p-4 md:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl flex flex-col relative border border-slate-100 my-auto animate-in zoom-in-95 duration-200">
        <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight mb-1">Upload Custom Document</h3>
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-6">Category: {category}</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Document Name</label>
            <input 
              type="text" 
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Bank Balance Certificate, HSC Transcript"
              className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none text-xs focus:ring-4 focus:ring-slate-500/10 focus:border-slate-800 transition-all font-medium"
            />
          </div>
          
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Select File</label>
            <div className="relative border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-slate-400 transition-colors">
              <input 
                type="file" 
                required
                accept="application/pdf,image/*"
                onChange={e => setFile(e.target.files?.[0] || null)}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <UploadCloud className="mx-auto mb-2 text-slate-400 animate-bounce" size={24} />
              <p className="text-xs text-slate-600 font-bold truncate max-w-full">
                {file ? file.name : "Click or drag file here"}
              </p>
              <p className="text-[9px] text-slate-400 mt-1 uppercase">PDF, JPG, PNG (Max 5MB)</p>
            </div>
          </div>
          
          <div className="flex gap-3 pt-2">
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 py-3 text-[10px] font-black rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 uppercase tracking-widest transition-all"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={!name.trim() || !file}
              className="flex-1 py-3 text-[10px] font-black rounded-xl bg-slate-900 text-white hover:bg-black uppercase tracking-widest transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              Upload
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

const DocumentManager = ({ leadId, isAdminTier, onStatsUpdate }) => {
  const [data, setData] = useState({ requirements: [], uploads: [] });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [previewFile, setPreviewFile] = useState(null);
  const [customUploadGroup, setCustomUploadGroup] = useState(null);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [activeCategoryTab, setActiveCategoryTab] = useState("Personal ID");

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

  const handleCustomUpload = async (file, docName) => {
    if (!file) return;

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

    // Auto-append category marker if uploaded inside a specific category (not Other Documents)
    let finalDocName = docName;
    if (customUploadGroup && customUploadGroup !== "Other Documents") {
      const markers = {
        "Personal ID": "Personal ID",
        "Educational Documents": "Educational Document",
        "Financial/Bank Documents": "Financial Document",
        "Affidavit Documents": "Affidavit Document",
        "Offer & CAS Documents": "Offer/CAS Document",
        "Payment Receipts/TT Copy": "Payment Receipt",
        "Previous Visa History": "Previous Visa History",
        "Visa Filed Document": "Visa Filed Document"
      };
      const marker = markers[customUploadGroup] || customUploadGroup;
      finalDocName = `${docName} (${marker})`;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("documentName", finalDocName);

    setUploading(docName);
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

  const allDocs = [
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
      onCheck: () => {},
      uploading: uploading === u.document_name
    }))
  ];

  // Group allDocs by category
  const groupedDocs = CATEGORIES.reduce((acc, cat) => {
    acc[cat.name] = [];
    return acc;
  }, {});

  const filteredDocs = allDocs.filter(doc => 
    doc.req.document_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  filteredDocs.forEach(doc => {
    const cat = categorizeDocument(doc.req.document_name);
    if (groupedDocs[cat]) {
      groupedDocs[cat].push(doc);
    } else {
      groupedDocs["Other Documents"].push(doc);
    }
  });

  if (loading) return <div className="p-10 text-center text-xs text-slate-400 uppercase font-black tracking-widest animate-pulse">Checking checklist...</div>;

  return (
    <div className="p-6 pt-0 space-y-6">
      {/* Search & Custom Upload */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between px-2">
        <div className="relative w-full md:max-w-xs">
          <input 
            type="text"
            placeholder="Search documents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:border-slate-400 bg-slate-50/50 font-medium transition-all"
          />
          <FileText className="absolute left-3 top-3 text-slate-400" size={14} />
        </div>
        
        <button 
          onClick={() => setCustomUploadGroup(activeCategoryTab || "Other Documents")}
          className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-md active:scale-95"
        >
          <Plus size={14} />
          Upload Custom File
        </button>
      </div>

      {/* Premium Wrapped Categories Tabs (all visible on screen without scroll) */}
      <div className="flex flex-wrap gap-2 pb-3 pt-1">
        {CATEGORIES.map(cat => {
          const isActive = activeCategoryTab === cat.name;
          const CatIcon = cat.icon;
          const docs = groupedDocs[cat.name] || [];
          const uploadedCount = docs.filter(d => d.upload).length;
          
          let badgeText = "";
          let badgeColorClass = "";
          
          if (docs.length > 0) {
            if (uploadedCount === docs.length) {
              badgeText = "100%";
              badgeColorClass = isActive
                ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                : "bg-emerald-50 text-emerald-600 border-emerald-100";
            } else {
              badgeText = `${uploadedCount}/${docs.length}`;
              badgeColorClass = isActive 
                ? "bg-white/60 text-current border-white/40" 
                : "bg-slate-50 text-slate-400 border-slate-100";
            }
          } else {
            badgeText = "0";
            badgeColorClass = "bg-slate-50 text-slate-400 border-slate-100";
          }
          
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => setActiveCategoryTab(cat.name)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider transition-all duration-300 whitespace-nowrap shrink-0 ${
                  isActive 
                    ? `${cat.color} border-current ring-1 ring-current/15 shadow-sm`
                    : 'bg-white hover:bg-slate-50 text-slate-500 border-slate-200 hover:border-slate-300'
                }`}
              >
                <CatIcon size={13} className="shrink-0" />
                <span>{cat.name}</span>
                <span className={`text-[9px] font-bold px-1.5 py-0.25 rounded-lg border transition-all ${badgeColorClass}`}>
                  {badgeText}
                </span>
              </button>
            );
        })}
      </div>

      {/* Targeted Unified Table for Candidate Documents */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in duration-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b sticky top-0 bg-white z-10">
              <tr className="text-[9px] uppercase text-slate-500 font-black tracking-widest">
                <th className="py-2 px-4 w-[35%] pl-6">Document Details</th>
                <th className="py-2 px-4 w-[15%] text-center">Handed Over</th>
                <th className="py-2 px-4 w-[15%]">Type</th>
                <th className="py-2 px-4 w-[15%] text-center">Status</th>
                <th className="py-2 px-4 w-[20%] text-right pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(() => {
                const docs = groupedDocs[activeCategoryTab] || [];
                if (docs.length === 0) {
                  return (
                    <tr className="bg-white">
                      <td colSpan={5} className="p-12 text-center bg-slate-50/10">
                        <div className="flex flex-col items-center justify-center text-slate-400 gap-2">
                          <FolderOpen className="text-slate-300" size={32} />
                          <span className="text-xs font-black uppercase tracking-wider text-slate-400 mt-2">No Requirements</span>
                          <p className="text-[10px] text-slate-400 font-medium max-w-xs leading-relaxed uppercase tracking-wide">
                            No document requirements have been mapped to this lead under "{activeCategoryTab}" yet.
                          </p>
                          <button
                            onClick={() => setCustomUploadGroup(activeCategoryTab)}
                            className="mt-3 px-4 py-2.5 bg-slate-900 hover:bg-black text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-95"
                          >
                            Upload Custom File
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }
                
                return (
                  <>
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
                      />
                    ))}
                    {/* localized inline add button for clean alignment when category has documents */}
                    <tr className="bg-white hover:bg-slate-50/20">
                      <td colSpan={5} className="p-3 text-right pr-6 bg-slate-50/5 border-t border-slate-100">
                        <button
                          onClick={() => setCustomUploadGroup(activeCategoryTab)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-slate-200 hover:border-slate-300 shadow-sm"
                        >
                          <Plus size={12} /> Add Extra Document
                        </button>
                      </td>
                    </tr>
                  </>
                );
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {previewFile && (
        <FilePreviewModal 
          file={previewFile} 
          onClose={() => setPreviewFile(null)} 
        />
      )}

      {customUploadGroup && (
        <CustomUploadModal 
          category={customUploadGroup}
          onClose={() => setCustomUploadGroup(null)}
          onUpload={handleCustomUpload}
        />
      )}
    </div>
  );
};

export default LeadDetails;
