import { Button } from "@/components/ui/button";
import { Receipt, BarChart3, Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const actions = [
  {
    titleKey: "uploadReceiptuser", 
    descriptionKey: "uploadReceiptDescription",
    icon: Receipt,
    buttonTextKey: "startUpload",
    bgColor: "bg-gradient-to-br from-blue-600 to-indigo-600",
    action: "upload",
  },
  {
    titleKey: "admin_actions.viewAnalytics.title",
    descriptionKey: "admin_actions.viewAnalytics.description",
    icon: BarChart3,
    buttonTextKey: "admin_actions.viewAnalytics.button",
    bgColor: "bg-gradient-to-br from-emerald-600 to-teal-600",
    action: "analytics",
  },
  {
    titleKey: "admin_actions.exportData.title",
    descriptionKey: "admin_actions.exportData.description",
    icon: Download,
    buttonTextKey: "admin_actions.exportData.button",
    bgColor: "bg-gradient-to-br from-amber-500 to-orange-500",
    action: "export",
  },
];

export function ActionCards({ onOpenInsights }) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleAction = (actionType) => {
    if (actionType === "export") {
      navigate("/export");
    } else if (actionType === "upload") {
      // Navigate to receipts page for upload
      navigate("/receipts");
    } else if (actionType === "analytics") {
      // Open AI insights dialog
      if (onOpenInsights) {
        onOpenInsights();
      }
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <div
            key={action.titleKey}
            className={`${action.bgColor} rounded-2xl p-8 text-white hover:scale-105 transition-transform duration-300`}
          >
            <div className="flex flex-col h-full">
              <div className="bg-white/20 w-fit p-3 rounded-xl mb-6 backdrop-blur-sm">
                <Icon className="h-8 w-8 text-white" />
              </div>

              <h3 className="text-xl font-bold mb-2">{t(action.titleKey)}</h3>
              <p className="text-sm text-white/90 mb-6 flex-1">
                {t(action.descriptionKey)}
              </p>

              <Button
                variant="secondary"
                className="bg-white/20 hover:bg-white/30 text-white border-0 w-full font-semibold"
                onClick={() => handleAction(action.action)}
              >
                {t(action.buttonTextKey)}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}