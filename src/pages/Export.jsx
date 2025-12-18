import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../contexts/useAppContext';
import { useTranslation } from 'react-i18next';
import { FileDown, FileSpreadsheet, FileText, Download, CheckCircle, Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import axios from '../config/axios.config';
import { subscriptionService } from '../services/subscription.service';
import { authService } from '../services/auth.service';

// Helper function to get dashboard path based on user role
const getDashboardPath = (user) => {
  if (!user) return "/dashboard";
  switch (user.role) {
    case "admin":
      return "/admindashboard";
    case "business":
      return "/businessdashboard";
    default:
      return "/dashboard";
  }
};

export default function Export() {
  const { theme } = useAppContext();
  const { t } = useTranslation();
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const [selectedFormat, setSelectedFormat] = useState(null); // 'excel' or 'pdf'
  const [isExporting, setIsExporting] = useState(false);
  const [exportComplete, setExportComplete] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [fileName, setFileName] = useState(null);
  const [error, setError] = useState(null);
  const [hasAccess, setHasAccess] = useState(null); // null = loading, true/false = checked
  const [userPlan, setUserPlan] = useState('');
  const [user, setUser] = useState(null);

  // Get dashboard path for current user
  const dashboardPath = getDashboardPath(user);

  // Check if user has access to export functionality
  useEffect(() => {
    const checkAccess = async () => {
      try {
        // Check if user is admin
        const storedUser = authService.getStoredUser();
        setUser(storedUser);
        
        if (storedUser?.role === "admin" || storedUser?.role === "business") {
          setHasAccess(true);
          setUserPlan(storedUser?.role === "admin" ? "Admin" : "Business");
          return;
        }
        
        // Check subscription for non-admin/business users
        const response = await subscriptionService.getCurrentSubscription();
        const plan = response.data?.subscription?.plan || 'free';
        setUserPlan(plan);
        
        const premiumPlans = ["Premium Customer", "Premium Consumer", "Specialized Business"];
        const access = premiumPlans.includes(plan);
        setHasAccess(access);
        
        if (!access) {
          // Redirect to pricing page after a brief moment
          setTimeout(() => {
            navigate('/pricing');
          }, 3000);
        }
      } catch (err) {
        console.error("Failed to check subscription:", err);
        setHasAccess(false);
      }
    };

    checkAccess();
  }, [navigate]);

  const handleExport = async (format) => {
    setSelectedFormat(format);
    setIsExporting(true);
    setError(null);
    setExportComplete(false);

    try {
      const endpoint = format === 'excel' ? '/receipts/export/excel' : '/receipts/export/pdf';
      
      const response = await axios.get(endpoint, {
        responseType: 'blob',
      });

      // Create blob URL for download
      const blob = new Blob([response.data], {
        type: format === 'excel' 
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'application/pdf'
      });
      
      const url = window.URL.createObjectURL(blob);
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `receipts-export-${timestamp}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      
      setDownloadUrl(url);
      setFileName(filename);
      setExportComplete(true);

    } catch (err) {
      console.error('Export error:', err);
      let message = 'Failed to export data. Please try again.';
      // Try to parse error message when server returns JSON even for blob responseType
      try {
        if (err.response?.data) {
          const data = err.response.data;
          if (typeof data === 'object' && data.message) {
            message = data.message;
          } else if (data instanceof Blob) {
            const text = await data.text();
            try {
              const json = JSON.parse(text);
              message = json.message || message;
            } catch (e) {
              // ignore parse errors
            }
          }
        }
      } catch (e) {
        console.error('Error parsing export error response:', e);
      }
      setError(message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = () => {
    if (downloadUrl && fileName) {
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const resetExport = () => {
    setSelectedFormat(null);
    setExportComplete(false);
    setDownloadUrl(null);
    setFileName(null);
    setError(null);
  };

  // Show access denied message if user doesn't have premium plan
  if (hasAccess === false) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${
          isDark ? 'bg-dark-gray text-white' : 'bg-gray-50 text-slate-900'
        }`}
      >
        <Card className={`max-w-md p-8 text-center ${isDark ? 'bg-medium-gray border-slate-700' : 'bg-white'}`}>
          <Lock className="w-16 h-16 mx-auto mb-4 text-yellow-500" />
          <h2 className="text-2xl font-bold mb-4">{t("export.premiumFeature")}</h2>
          <p className="mb-6 text-gray-600 dark:text-gray-300">
            {t("export.premiumRequired")}
          </p>
          <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
            {t("export.currentPlan")}: <strong>{userPlan}</strong>
          </p>
          <Button
            onClick={() => navigate('/pricing')}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white"
          >
            {t("export.upgradeToPremium")}
          </Button>
          <Button
            onClick={() => navigate(dashboardPath)}
            className="w-full mt-3"
            variant="outline"
          >
            {t("export.backToDashboard")}
          </Button>
        </Card>
      </div>
    );
  }

  // Show loading while checking access
  if (hasAccess === null) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${
          isDark ? 'bg-dark-gray text-white' : 'bg-gray-50 text-slate-900'
        }`}
      >
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isDark ? 'bg-dark-gray text-white' : 'bg-gray-50 text-slate-900'
      }`}
    >
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 flex-1 max-w-4xl py-8 mt-[6em]">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate(dashboardPath)}
            className={`mb-4 flex items-center gap-2 ${
              isDark ? 'text-purple-pastel hover:text-purple-shiny' : 'text-purple-soft hover:text-purple-medium'
            } transition-colors`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {t("export.backToDashboard")}
          </button>

          <h1 className="text-3xl font-bold mb-2">{t("export.title")}</h1>
          <p className={isDark ? 'text-gray-300' : 'text-slate-600'}>
            {t("export.subtitle")}
          </p>
        </div>

        {/* Export Options or Success View */}
        {!exportComplete ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Excel Export Card */}
            <Card
              className={`p-8 rounded-2xl cursor-pointer transition-all duration-300 hover:scale-105 ${
                isDark
                  ? 'bg-medium-gray border-slate-700 hover:border-purple-pastel'
                  : 'bg-white border-slate-200 hover:border-purple-soft hover:shadow-lg'
              } ${selectedFormat === 'excel' && isExporting ? 'ring-2 ring-purple-pastel' : ''}`}
              onClick={() => !isExporting && handleExport('excel')}
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div
                  className={`w-20 h-20 rounded-full flex items-center justify-center ${
                    isDark ? 'bg-emerald-500/20' : 'bg-emerald-50'
                  }`}
                >
                  {isExporting && selectedFormat === 'excel' ? (
                    <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="w-10 h-10 text-emerald-600" />
                  )}
                </div>

                <div>
                  <h3 className="text-xl font-bold mb-2">{t("export.excelTitle")}</h3>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                    {t("export.excelDesc")}
                  </p>
                </div>

                <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>
                  <ul className="space-y-1">
                    <li>✓ {t("export.excelEditable")}</li>
                    <li>✓ {t("export.excelFiltering")}</li>
                    <li>✓ {t("export.excelCalculations")}</li>
                  </ul>
                </div>

                {isExporting && selectedFormat === 'excel' && (
                  <p className="text-sm text-purple-pastel animate-pulse">{t("export.generating", { format: "Excel" })}</p>
                )}
              </div>
            </Card>

            {/* PDF Export Card */}
            <Card
              className={`p-8 rounded-2xl cursor-pointer transition-all duration-300 hover:scale-105 ${
                isDark
                  ? 'bg-medium-gray border-slate-700 hover:border-purple-pastel'
                  : 'bg-white border-slate-200 hover:border-purple-soft hover:shadow-lg'
              } ${selectedFormat === 'pdf' && isExporting ? 'ring-2 ring-purple-pastel' : ''}`}
              onClick={() => !isExporting && handleExport('pdf')}
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div
                  className={`w-20 h-20 rounded-full flex items-center justify-center ${
                    isDark ? 'bg-red-500/20' : 'bg-red-50'
                  }`}
                >
                  {isExporting && selectedFormat === 'pdf' ? (
                    <Loader2 className="w-10 h-10 text-red-600 animate-spin" />
                  ) : (
                    <FileText className="w-10 h-10 text-red-600" />
                  )}
                </div>

                <div>
                  <h3 className="text-xl font-bold mb-2">{t("export.pdfTitle")}</h3>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                    {t("export.pdfDesc")}
                  </p>
                </div>

                <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>
                  <ul className="space-y-1">
                    <li>✓ {t("export.pdfProfessional")}</li>
                    <li>✓ {t("export.pdfShare")}</li>
                    <li>✓ {t("export.pdfPrint")}</li>
                  </ul>
                </div>

                {isExporting && selectedFormat === 'pdf' && (
                  <p className="text-sm text-purple-pastel animate-pulse">{t("export.generating", { format: "PDF" })}</p>
                )}
              </div>
            </Card>
          </div>
        ) : (
          /* Success View */
          <Card
            className={`p-12 rounded-2xl text-center ${
              isDark ? 'bg-medium-gray border-slate-700' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex flex-col items-center space-y-6">
              <div className="w-24 h-24 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center">
                <CheckCircle className="w-12 h-12 text-emerald-600" />
              </div>

              <div>
                <h2 className="text-2xl font-bold mb-2">{t("export.complete")}</h2>
                <p className={`${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                  {t("export.readyDownload", { format: selectedFormat?.toUpperCase() })}
                </p>
              </div>

              <div
                className={`w-full max-w-md p-4 rounded-lg ${
                  isDark ? 'bg-dark-gray' : 'bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {selectedFormat === 'excel' ? (
                      <FileSpreadsheet className="w-8 h-8 text-emerald-600" />
                    ) : (
                      <FileText className="w-8 h-8 text-red-600" />
                    )}
                    <div className="text-left">
                      <p className="font-medium text-sm">{fileName}</p>
                      <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>
                        {selectedFormat === 'excel' ? 'Excel Spreadsheet' : 'PDF Document'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <Button
                  onClick={handleDownload}
                  className="bg-gradient-to-r from-purple-pastel to-purple-shiny hover:from-purple-shiny hover:to-purple-pastel text-white px-8 py-6 text-lg"
                >
                  <Download className="w-5 h-5 mr-2" />
                  {t("export.download")}
                </Button>

                <Button
                  onClick={resetExport}
                  variant="outline"
                  className={`px-8 py-6 text-lg ${
                    isDark
                      ? 'border-slate-600 hover:bg-slate-800'
                      : 'border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {t("export.exportAnother")}
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Error Message */}
        {error && (
          <div className="mt-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20">
            <p className="text-red-500 text-center">{error}</p>
            <Button
              onClick={resetExport}
              variant="outline"
              className="mt-4 mx-auto block border-red-500 text-red-500 hover:bg-red-500/10"
            >
              {t("retry") || "Try Again"}
            </Button>
          </div>
        )}

        {/* Info Section */}
        {!exportComplete && !isExporting && (
          <div className={`mt-8 p-6 rounded-xl ${isDark ? 'bg-medium-gray' : 'bg-blue-50'}`}>
            <h3 className={`font-semibold mb-3 ${isDark ? 'text-blue-300' : 'text-blue-900'}`}>
              💡 {t("export.infoTitle")}
            </h3>
            <ul className={`text-sm space-y-2 ${isDark ? 'text-gray-400' : 'text-slate-700'}`}>
              <li>• {t("export.info1")}</li>
              <li>• {t("export.info2")}</li>
              <li>• {t("export.info3")}</li>
              <li>• {t("export.info4")}</li>
              <li>• {t("export.info5")}</li>
            </ul>
          </div>
        )}
      </main>
    </div>
  );
}
