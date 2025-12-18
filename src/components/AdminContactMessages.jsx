import React, { useState, useEffect } from "react";
import { MessageSquare, Mail, Clock, CheckCircle, Trash2, Eye, User } from "lucide-react";
import { contactService } from "@/services/contact.service";
import { useTranslation } from "react-i18next";

const AdminContactMessages = ({ theme }) => {
  const { t, i18n } = useTranslation();
  const isDark = theme === "dark";
  
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, unread: 0, read: 0, replied: 0 });
  const [filter, setFilter] = useState("all"); // all, unread, read, replied
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  useEffect(() => {
    setCurrentPage(1); // Reset to first page when filter changes
    loadMessages();
    loadStats();
  }, [filter]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const params = filter !== "all" ? { status: filter } : {};
      const data = await contactService.getAllMessages(params);
      const messagesList = data.messages || [];
      setMessages(messagesList);
    } catch (error) {
      console.error("Failed to load contact messages:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const data = await contactService.getStats();
      setStats(data);
    } catch (error) {
      console.error("Failed to load stats:", error);
    }
  };

  const handleStatusChange = async (messageId, newStatus) => {
    try {
      await contactService.updateMessageStatus(messageId, { status: newStatus });
      await loadMessages();
      await loadStats();
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  const handleDelete = async (messageId) => {
    if (!confirm(t("supportEmails.deleteConfirm"))) return;
    
    try {
      await contactService.deleteMessage(messageId);
      await loadMessages();
      await loadStats();
      setShowDetails(false);
    } catch (error) {
      console.error("Failed to delete message:", error);
    }
  };

  const handleViewDetails = (message) => {
    setSelectedMessage(message);
    setShowDetails(true);
    if (message.status === "unread") {
      handleStatusChange(message._id, "read");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "unread":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200";
      case "read":
        return "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200";
      case "replied":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200";
      default:
        return "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200";
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString(i18n.language, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className={`rounded-xl border ${isDark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-200"} p-6`}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-100 dark:bg-indigo-900/60 rounded-lg">
            <MessageSquare className="h-5 w-5 text-indigo-600 dark:text-indigo-200" />
          </div>
          <div>
            <h2 className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
              {t("supportEmails.title")}
            </h2>
            <p className={`text-sm ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              {t("supportEmails.subtitle", { total: stats.total, unread: stats.unread })}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {["all", "unread", "read", "replied"].map((filterType) => (
          <button
            key={filterType}
            onClick={() => setFilter(filterType)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors focus:outline-none focus-visible:outline-none border border-transparent ${
              filter === filterType
                ? "bg-indigo-600 text-white"
                : isDark
                ? "bg-slate-700 text-slate-300 hover:bg-slate-600"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {t(`supportEmails.filters.${filterType}`)}
            {filterType === "all" && ` (${stats.total})`}
            {filterType === "unread" && ` (${stats.unread})`}
            {filterType === "read" && ` (${stats.read})`}
            {filterType === "replied" && ` (${stats.replied})`}
          </button>
        ))}
      </div>

      {/* Messages List */}
      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
          <p className={`mt-2 ${isDark ? "text-slate-400" : "text-slate-500"}`}>{t("supportEmails.loading")}</p>
        </div>
      ) : messages.length === 0 ? (
        <div className="text-center py-8">
          <MessageSquare className={`h-12 w-12 mx-auto mb-3 ${isDark ? "text-slate-600" : "text-slate-400"}`} />
          <p className={`${isDark ? "text-slate-400" : "text-slate-500"}`}>{t("supportEmails.empty")}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
            <thead className={isDark ? "bg-slate-800" : "bg-slate-100"}>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">{t("supportEmails.columns.name")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">{t("supportEmails.columns.email")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">{t("supportEmails.columns.message")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">{t("supportEmails.columns.date")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">{t("supportEmails.columns.actions")}</th>
              </tr>
            </thead>
            <tbody className={isDark ? "bg-slate-900" : "bg-white"}>
              {messages.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((message) => {
                return (
                  <tr
                    key={message._id}
                    className={`border-b ${isDark ? "border-slate-800" : "border-slate-100"} hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer`}
                    onClick={() => handleViewDetails(message)}
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                        {message.userId?.name || `${message.firstName} ${message.lastName}`}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                        {message.userId?.email || message.email}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {message.message}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">
                      {formatDate(message.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                      <div className="flex items-center gap-2">
                        {message.status !== "replied" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStatusChange(message._id, "replied");
                            }}
                            className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-200 hover:bg-emerald-200 dark:hover:bg-emerald-800 transition-colors focus:outline-none focus-visible:outline-none border border-transparent"
                            title={t("supportEmails.markReplied")}
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(message._id);
                          }}
                          className="p-2 rounded-lg bg-red-100 dark:bg-red-900/60 text-red-700 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800 transition-colors focus:outline-none focus-visible:outline-none border border-transparent"
                          title={t("supportEmails.delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Controls */}
      {!loading && messages.length > 0 && (
        <div className={`p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-t ${isDark ? "border-slate-700 text-gray-300" : "border-slate-200 text-gray-500"}`}>
          <div className="text-sm">
            {t("showing_receipts", {
              start: Math.min(messages.length, (currentPage - 1) * pageSize + 1),
              end: Math.min(messages.length, currentPage * pageSize),
              total: messages.length
            }) || `Showing ${Math.min(messages.length, (currentPage - 1) * pageSize + 1)} to ${Math.min(messages.length, currentPage * pageSize)} of ${messages.length}`}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className={`px-3 py-1 border rounded disabled:opacity-50 ${isDark ? "bg-transparent text-gray-300 border-gray-600" : ""}`}
            >
              {t("previous") || "Previous"}
            </button>
            <div className="inline-flex items-center border rounded overflow-hidden">
              {Array.from({ length: Math.ceil(messages.length / pageSize) }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentPage(idx + 1)}
                  className={`px-3 py-1 ${currentPage === idx + 1 ? "bg-purple-600 text-white" : isDark ? "text-gray-300" : "text-gray-600"}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCurrentPage(Math.min(Math.ceil(messages.length / pageSize), currentPage + 1))}
              disabled={currentPage >= Math.ceil(messages.length / pageSize)}
              className={`px-3 py-1 border rounded disabled:opacity-50 ${isDark ? "bg-transparent text-gray-300 border-gray-600" : ""}`}
            >
              {t("next") || "Next"}
            </button>
          </div>
        </div>
      )}

      {/* Message Details Modal */}
      {showDetails && selectedMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowDetails(false)}>
          <div
            className={`max-w-2xl w-full rounded-xl ${isDark ? "bg-slate-800" : "bg-white"} p-6 max-h-[90vh] overflow-y-auto`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className={`text-2xl font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
                  {t("supportEmails.viewDetailsTitle", { name: `${selectedMessage.firstName} ${selectedMessage.lastName}` })}
                </h2>
                <p className={`text-sm ${isDark ? "text-slate-400" : "text-slate-600"} mt-1`}>
                  {selectedMessage.email}
                </p>
              </div>
              <button
                onClick={() => setShowDetails(false)}
                className={`p-2 rounded-lg ${isDark ? "hover:bg-slate-700" : "hover:bg-slate-100"}`}
                aria-label={t("close")}
              >
                ✕
              </button>
            </div>

            <div className={`p-4 rounded-lg ${isDark ? "bg-slate-700" : "bg-slate-50"} mb-4`}>
              <p className={`${isDark ? "text-slate-200" : "text-slate-800"} whitespace-pre-wrap`}>
                {selectedMessage.message}
              </p>
            </div>

            <div className={`text-sm ${isDark ? "text-slate-400" : "text-slate-600"} space-y-2 mb-4`}>
              <p>
                <strong>{t("status")}:</strong> <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusColor(selectedMessage.status)}`}>{t(`supportEmails.status.${selectedMessage.status}`)}</span>
              </p>
              <p><strong>{t("supportEmails.received")}:</strong> {formatDate(selectedMessage.createdAt)}</p>
              {selectedMessage.repliedAt && (
                <p><strong>{t("supportEmails.replied")}:</strong> {formatDate(selectedMessage.repliedAt)}</p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => window.location.href = `mailto:${selectedMessage.email}`}
                className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors focus:outline-none focus-visible:outline-none border border-transparent"
              >
                {t("supportEmails.replyEmail")}
              </button>
              {selectedMessage.status !== "replied" && (
                <button
                  onClick={() => {
                    handleStatusChange(selectedMessage._id, "replied");
                    setShowDetails(false);
                  }}
                  className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors focus:outline-none focus-visible:outline-none border border-transparent"
                >
                  {t("supportEmails.markAsReplied")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminContactMessages;
