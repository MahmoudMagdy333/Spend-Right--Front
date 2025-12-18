import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Eye, Edit, Trash2, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/useToast";
import Toast from "@/components/Toast";
import { ConfirmDialog, DetailModal, EditModal } from "@/components/Modals";
import ViewAllUsersModal from "./ViewAllUsersModal";
import { useTranslation } from "react-i18next";
import { useAppContext } from "@/contexts/useAppContext";
import { adminService } from "@/services/admin.service";

// Helper function to get initials from name
const getInitials = (name) => {
  if (!name) return "??";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Helper function to get role styling
const getRoleStyle = (role) => {
  const styles = {
    admin: { color: "bg-indigo-50 text-indigo-600", bg: "bg-indigo-100 text-indigo-700" },
    user: { color: "bg-blue-50 text-blue-600", bg: "bg-emerald-100 text-emerald-700" },
    business: { color: "bg-amber-50 text-amber-600", bg: "bg-amber-100 text-amber-700" },
  };
  return styles[role?.toLowerCase()] || styles.user;
};

// Helper function to get plan styling
const getPlanStyle = (plan) => {
  const styles = {
    free: "bg-slate-50 text-slate-600",
    "classic consumer": "bg-blue-50 text-blue-600",
    "premium consumer": "bg-purple-50 text-purple-600",
    // New naming: customer instead of consumer
    "classic customer": "bg-blue-50 text-blue-600",
    "premium customer": "bg-purple-50 text-purple-600",
    "specialized business": "bg-amber-50 text-amber-600",
  };
  return styles[plan?.toLowerCase()] || styles.free;
};

// Helper function to get status styling
const getStatusStyle = (status) => {
  const s = (status || "").toLowerCase();
  const styles = {
    active: "bg-emerald-50 text-emerald-600",
    inactive: "bg-slate-50 text-slate-600",
    pending: "bg-amber-50 text-amber-600",
  };
  return styles[s] || styles.inactive;
};

export default function UsersTable({ theme }) {
  const { t, i18n } = useTranslation();
  const { toasts, showToast, removeToast } = useToast();
  const { theme: ctxTheme } = useAppContext() || {};
  const usedTheme = theme || ctxTheme || "light";

  const [currentUsers, setCurrentUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showViewAllModal, setShowViewAllModal] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  const isRTL = i18n?.language?.startsWith("ar");

  const normalizePlanValue = (rawPlan = "") => {
    let r = (rawPlan || "").toString().toLowerCase().trim();
    // Normalize legacy forms: customer -> consumer, hyphens/underscores to spaces
    r = r.replace(/customer/gi, "consumer");
    r = r.replace(/[_-]/g, " ");
    // Normalize consumer-only value to classic consumer
    if (r === "consumer") return "classic consumer";
    if (r.includes("consumer premium") || r.includes("consumer premium") || r.includes("premium")) return "premium consumer";
    if (r.includes("specialized") || r.includes("business")) return "specialized business";
    if (r.includes("classic") && r.includes("consumer")) return "classic consumer";
    return r || "free";
  };

  const formatUser = (apiUser = {}) => {
    const role = (apiUser.role || "user").toLowerCase();
    const roleStyle = getRoleStyle(role);
    const subscriptionStatus = (apiUser.status || "active").toLowerCase();
    const rawPlan = apiUser.subscription?.plan || apiUser.activePlan || "free";
    const activePlan = normalizePlanValue(rawPlan);

    return {
      id: apiUser.id || apiUser._id || Date.now(),
      name: apiUser.name || apiUser.fullName || "Unnamed",
      email: apiUser.email || "",
      role: role,
      plan: activePlan,
      planColor: getPlanStyle(activePlan),
      registeredDate:
        new Date(apiUser.createdAt || apiUser.registeredAt || Date.now()).toLocaleDateString(),
      status: subscriptionStatus,
      roleColor: roleStyle.color,
      statusColor: getStatusStyle(subscriptionStatus),
      initials: getInitials(apiUser.name || apiUser.fullName || ""),
      avatarBg: roleStyle.bg,
    };
  };

  // Fetch users on mount
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await adminService.getAllUsers();
        const formattedUsers = (data?.users || []).map(formatUser);
        setCurrentUsers(formattedUsers);
      } catch (error) {
        console.error("Failed to fetch users:", error);
        showToast(t("usersTable.fetchError") || "Failed to fetch users", "error");
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleView = (user) => {
    setSelectedUser(user);
    setShowDetailModal(true);
  };

  const handleEdit = (user) => {
    setSelectedUser(user);
    setShowEditModal(true);
  };

  const handleEditFromRaw = (rawUser) => {
    const formatted = formatUser(rawUser);
    setSelectedUser(formatted);
    setShowEditModal(true);
    setShowViewAllModal(false);
  };

  const handleSaveEdit = async (formData) => {
    if (!selectedUser) return;
    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        role: (formData.role || selectedUser.role || "user").toLowerCase(),
        // Support updating plan; send multiple possible fields for backend compatibility
        plan: (formData.plan || selectedUser.plan || "free").toLowerCase(),
        activePlan: (formData.plan || selectedUser.plan || "free").toLowerCase(),
        subscription: { plan: (formData.plan || selectedUser.plan || "free").toLowerCase() },
      };

      await adminService.updateUser(selectedUser.id, payload);

      const newRoleStyle = getRoleStyle(payload.role);
      setCurrentUsers((prevUsers) =>
        prevUsers.map((u) =>
          u.id === selectedUser.id
            ? {
                ...u,
                name: payload.name,
                email: payload.email,
                role: payload.role,
                roleColor: newRoleStyle.color,
                avatarBg: newRoleStyle.bg,
                plan: payload.plan,
                planColor: getPlanStyle(payload.plan),
                initials: getInitials(payload.name),
              }
            : u
        )
      );

      // local state already updated above

      showToast(t("usersTable.userUpdated", { name: payload.name }), "success", 3000);
    } catch (error) {
      console.error("Failed to update user:", error);
      showToast(t("usersTable.updateError") || "Failed to update user", "error");
    }
    setShowEditModal(false);
    setSelectedUser(null);
  };

  const handleDelete = (user) => {
    setSelectedUser(user);
    setShowConfirmDialog(true);
  };

  const confirmDelete = async () => {
    if (!selectedUser) return;
    try {
      await adminService.deleteUser(selectedUser.id);
      setCurrentUsers((prevUsers) => prevUsers.filter((u) => u.id !== selectedUser.id));
      showToast(t("usersTable.userDeleted", { name: selectedUser.name }), "delete", 4000);
    } catch (error) {
      console.error("Failed to delete user:", error);
      showToast(t("usersTable.deleteError") || "Failed to delete user", "error");
    }
    setShowConfirmDialog(false);
    setSelectedUser(null);
  };

  const handleViewAll = () => setShowViewAllModal(true);

  return (
    <>
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
          duration={toast.duration}
        />
      ))}

      {showDetailModal && selectedUser && (
        <DetailModal
          title={t("usersTable.userDetails")}
          details={[
            { label: t("usersTable.name"), value: selectedUser.name },
            { label: t("usersTable.email"), value: selectedUser.email },
            {
              label: t("usersTable.role"),
              value: t(`usersTable.role${selectedUser.role.charAt(0).toUpperCase() + selectedUser.role.slice(1)}`),
            },
            {
              label: t("usersTable.registeredDate"),
              value: selectedUser.registeredDate,
            },
            {
              label: t("usersTable.plan"),
              value: (() => {
                  const planMap = {
                  'free': 'Free',
                  'classic consumer': 'ClassicConsumer',
                  'classic customer': 'ClassicConsumer',
                  'premium consumer': 'PremiumConsumer',
                  'premium customer': 'PremiumConsumer',
                  'consumer-premium': 'PremiumConsumer',
                  'specialized business': 'SpecializedBusiness',
                };
                const key = planMap[selectedUser.plan?.toLowerCase()] || 'Free';
                return t(`usersTable.plan${key}`);
              })(),
            },
          ]}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedUser(null);
          }}
        />
      )}

      {/* Edit Modal */}
      {showEditModal && selectedUser && (
        <EditModal
          title={t("usersTable.editUser")}
          fields={[
            {
              name: "name",
              label: t("usersTable.name"),
              value: selectedUser.name,
              type: "text",
              required: true,
            },
            {
              name: "email",
              label: t("usersTable.email"),
              value: selectedUser.email,
              type: "email",
              required: true,
            },
            {
              name: "role",
              label: t("usersTable.role"),
              value: selectedUser.role,
              type: "select",
              options: [
                { value: "admin", label: t("usersTable.roleAdmin") },
                { value: "user", label: t("usersTable.roleUser") },
                { value: "business", label: t("usersTable.roleBusiness") },
              ],
              required: true,
            },
            {
              name: "plan",
              label: t("usersTable.plan"),
              value: selectedUser.plan,
              type: "select",
              options: [
                { value: "free", label: t("usersTable.planFree") },
                { value: "classic consumer", label: t("usersTable.planClassicConsumer") },
                { value: "premium consumer", label: t("usersTable.planPremiumConsumer") },
                { value: "specialized business", label: t("usersTable.planSpecializedBusiness") },
              ],
              required: true,
            },
          ]}
          onSave={handleSaveEdit}
          onClose={() => {
            setShowEditModal(false);
            setSelectedUser(null);
          }}
        />
      )}

      {/* View All Users Modal */}
      <ViewAllUsersModal
        isOpen={showViewAllModal}
        onClose={() => setShowViewAllModal(false)}
        onEdit={handleEditFromRaw}
      />

      {/* Confirm Delete Dialog */}
      {showConfirmDialog && selectedUser && (
        <ConfirmDialog
          title={t("usersTable.confirmDeleteTitle")}
          message={t("usersTable.confirmDelete", { name: selectedUser.name })}
          onConfirm={confirmDelete}
          onCancel={() => {
            setShowConfirmDialog(false);
            setSelectedUser(null);
          }}
        />
      )}

      <div
        className={`${
          usedTheme === "light"
            ? "bg-white border border-slate-100"
            : "bg-dark-gray border border-slate-500"
        } rounded-xl shadow-sm `}
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h3
            className={`text-lg font-bold ${
              usedTheme === "light" ? "text-slate-800" : "text-white"
            }`}
          >
            {t("usersTable.recentUsers")}
          </h3>
          <button
            onClick={handleViewAll}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors focus:outline-none focus-visible:outline-none border border-transparent"
          >
            {t("usersTable.viewAllUsers")}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table
            className={`w-full ${
              isRTL ? "direction-rtl text-right" : "text-left"
            }`}
          >
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-4">
                  {t("usersTable.name")}
                </th>
                <th className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-4">
                  {t("usersTable.email")}
                </th>
                <th className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-4">
                  {t("usersTable.role")}
                </th>
                <th className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-4">
                  {t("usersTable.registeredDate")}
                </th>
                <th className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-4">
                  {t("usersTable.plan")}
                </th>
                <th className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-6 py-4">
                  {t("usersTable.actions")}
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                      <span className="text-slate-500">{t("loading") || "Loading..."}</span>
                    </div>
                  </td>
                </tr>
              ) : currentUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-slate-500">
                    {t("usersTable.noUsers") || "No users found"}
                  </td>
                </tr>
              ) : (
                currentUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((user) => {
                // Capitalize first letter for translation key lookup
                const roleKey = user.role.charAt(0).toUpperCase() + user.role.slice(1);
                const roleLabel = t(`usersTable.role${roleKey}`);
                
                // Get plan label with proper translation key
                const getPlanLabel = (plan) => {
                  const planMap = {
                    'free': 'Free',
                    'classic consumer': 'ClassicConsumer',
                    'classic customer': 'ClassicConsumer',
                    'premium consumer': 'PremiumConsumer',
                    'premium customer': 'PremiumConsumer',
                    'consumer-premium': 'PremiumConsumer',
                    'specialized business': 'SpecializedBusiness',
                  };
                  const key = planMap[plan?.toLowerCase()] || 'Free';
                  return t(`usersTable.plan${key}`);
                };
                const planLabel = getPlanLabel(user.plan);

                return (
                  <tr
                    key={user.id}
                    className="border-b border-slate-500 last:border-0 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback
                            className={`${user.avatarBg} font-semibold text-sm`}
                          >
                            {user.initials}
                          </AvatarFallback>
                        </Avatar>
                        <span className={`font-semibold ${usedTheme === "light" ? "text-slate-900" : "text-white"}`}>
                          {user.name}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-500">
                      {user.email}
                    </td>

                    <td className="px-6 py-4">
                      <Badge
                        variant="secondary"
                        className={`${user.roleColor} font-medium rounded-md px-3 py-1 text-xs border-0`}
                      >
                        {roleLabel}
                      </Badge>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-500">
                      {user.registeredDate}
                    </td>

                    <td className="px-6 py-4">
                      <Badge
                        variant="secondary"
                        className={`${user.planColor} font-medium rounded-md px-3 py-1 text-xs border-0`}
                      >
                        {planLabel}
                      </Badge>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <Button
                          onClick={() => handleView(user)}
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          onClick={() => handleEdit(user)}
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          onClick={() => handleDelete(user)}
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {!loading && currentUsers.length > 0 && (
          <div className={`p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-t ${usedTheme === "dark" ? "border-slate-600 text-gray-300" : "border-slate-200 text-gray-500"}`}>
            <div className="text-sm">
              {t("showing_receipts", {
                start: Math.min(currentUsers.length, (currentPage - 1) * pageSize + 1),
                end: Math.min(currentUsers.length, currentPage * pageSize),
                total: currentUsers.length
              }) || `Showing ${Math.min(currentUsers.length, (currentPage - 1) * pageSize + 1)} to ${Math.min(currentUsers.length, currentPage * pageSize)} of ${currentUsers.length}`}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className={`px-3 py-1 border rounded disabled:opacity-50 ${usedTheme === "dark" ? "bg-transparent text-gray-300 border-gray-600" : ""}`}
              >
                {t("previous") || "Previous"}
              </button>
              <div className="inline-flex items-center border rounded overflow-hidden">
                {Array.from({ length: Math.ceil(currentUsers.length / pageSize) }).map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentPage(idx + 1)}
                    className={`px-3 py-1 ${currentPage === idx + 1 ? "bg-purple-600 text-white" : usedTheme === "dark" ? "text-gray-300" : "text-gray-600"}`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setCurrentPage(Math.min(Math.ceil(currentUsers.length / pageSize), currentPage + 1))}
                disabled={currentPage >= Math.ceil(currentUsers.length / pageSize)}
                className={`px-3 py-1 border rounded disabled:opacity-50 ${usedTheme === "dark" ? "bg-transparent text-gray-300 border-gray-600" : ""}`}
              >
                {t("next") || "Next"}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
