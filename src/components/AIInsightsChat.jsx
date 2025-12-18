import React, { useState, useImperativeHandle, forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../contexts/useAppContext';
import axios from '../config/axios.config';

const AIInsightsChat = forwardRef((props, ref) => {
  const { theme } = useAppContext();
  const { i18n, t } = useTranslation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [insightsData, setInsightsData] = useState(null);
  const [viewMode, setViewMode] = useState(null); // 'weekly' or 'history'

  // Expose method to open dialog from parent
  useImperativeHandle(ref, () => ({
    openDialog: () => {
      setIsDialogOpen(true);
    },
    openWeeklyInsights: () => {
      setIsDialogOpen(true);
      handleGetWeeklyInsights();
    }
  }));

  const handleGetWeeklyInsights = async () => {
    setIsLoading(true);
    setViewMode('weekly');
    try {
      console.log('🔄 Fetching weekly insights...');
      const currentLanguage = i18n.language || 'en';
      const response = await axios.post('/insights/weekly', {
        language: currentLanguage
      });
      console.log('✅ Weekly insights response:', response);
      console.log('📊 Response data:', response.data);
      // Store the full response data, not just the nested data property
      setInsightsData(response.data);
    } catch (error) {
      console.error('❌ Weekly insights error:', error);
      console.error('Error response:', error.response);
      console.error('Error message:', error.message);
      setInsightsData({ error: error.response?.data?.message || error.message || 'Failed to load weekly insights. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetHistoryInsights = async () => {
    setIsLoading(true);
    setViewMode('history');
    try {
      console.log('🔄 Fetching history insights...');
      const currentLanguage = i18n.language || 'en';
      const response = await axios.get(`/insights/history?language=${currentLanguage}`);
      console.log('✅ History insights response:', response);
      console.log('📊 Response data:', response.data);
      // Access the correct nested data structure
      setInsightsData(response.data);
    } catch (error) {
      console.error('❌ History insights error:', error);
      console.error('Error response:', error.response);
      console.error('Error message:', error.message);
      setInsightsData({ error: error.response?.data?.message || error.message || 'Failed to load history insights. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToMenu = () => {
    setViewMode(null);
    setInsightsData(null);
  };

  return (
    <>
      {/* AI Insights Toggle Button */}
      <button
        onClick={() => setIsDialogOpen(!isDialogOpen)}
        className={`fixed bottom-6 right-6 z-50 w-16 h-16 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110 ${
          theme === 'dark'
            ? 'bg-gradient-to-br from-purple-pastel to-purple-shiny'
            : 'bg-gradient-to-br from-purple-soft to-light-pastel-purple'
        }`}
        aria-label="AI Insights"
      >
        <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
          />
        </svg>
      </button>

      {/* AI Insights Dialog */}
      {isDialogOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4">
          <div
            className={`w-full max-w-3xl rounded-2xl shadow-2xl p-6 ${
              theme === 'dark' ? 'bg-medium-gray text-white' : 'bg-white text-black'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-pastel to-light-pastel-purple flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="text-2xl font-bold">{t('aiInsights.title')}</h3>
                  <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    {t('aiInsights.subtitle')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsDialogOpen(false);
                  handleBackToMenu();
                }}
                className={`hover:bg-gray-200 ${theme === 'dark' ? 'hover:bg-gray-700' : ''} rounded-full p-2 transition`}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            {!viewMode ? (
              /* Main Menu */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Weekly Insights Card */}
                <button
                  onClick={handleGetWeeklyInsights}
                  disabled={isLoading}
                  className={`p-6 rounded-xl border-2 transition-all duration-300 hover:scale-105 ${
                    theme === 'dark'
                      ? 'border-purple-pastel hover:bg-purple-pastel/10'
                      : 'border-purple-soft hover:bg-purple-soft/10'
                  } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="flex flex-col items-center text-center space-y-3">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-pastel to-light-pastel-purple flex items-center justify-center">
                      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                        />
                      </svg>
                    </div>
                    <div>
                      <h4 className="text-xl font-semibold mb-2">{t('aiInsights.weeklyInsights')}</h4>
                      <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {t('aiInsights.weeklyInsightsDesc')}
                      </p>
                    </div>
                  </div>
                </button>

                {/* History Insights Card */}
                <button
                  onClick={handleGetHistoryInsights}
                  disabled={isLoading}
                  className={`p-6 rounded-xl border-2 transition-all duration-300 hover:scale-105 ${
                    theme === 'dark'
                      ? 'border-light-pastel-purple hover:bg-light-pastel-purple/10'
                      : 'border-purple-medium hover:bg-purple-medium/10'
                  } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="flex flex-col items-center text-center space-y-3">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-light-pastel-purple to-purple-medium flex items-center justify-center">
                      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                    <div>
                      <h4 className="text-xl font-semibold mb-2">{t('aiInsights.spendingHistory')}</h4>
                      <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {t('aiInsights.spendingHistoryDesc')}
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            ) : (
              /* Insights Display */
              <div className="space-y-4">
                {isLoading ? (
                  <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-pastel"></div>
                    <p className="mt-4 text-gray-500">{t('aiInsights.loading')}</p>
                  </div>
                ) : insightsData?.error ? (
                  <div className="text-center py-8">
                    <p className="text-red-500">{insightsData.error}</p>
                  </div>
                ) : (
                  <div className={`rounded-lg p-6 max-h-96 overflow-y-auto ${theme === 'dark' ? 'bg-dark-gray' : 'bg-gray-50'}`}>
                    {viewMode === 'weekly' && insightsData && (
                      <div className="space-y-4">
                        <h4 className="text-lg font-semibold mb-3">{t('aiInsights.weeklyFinancialInsights')}</h4>
                        {insightsData.insights ? (
                          <div className="whitespace-pre-wrap">{insightsData.insights}</div>
                        ) : insightsData.insight ? (
                          <div className="whitespace-pre-wrap">{insightsData.insight}</div>
                        ) : (
                          <pre className="whitespace-pre-wrap">{JSON.stringify(insightsData, null, 2)}</pre>
                        )}
                      </div>
                    )}

                    {viewMode === 'history' && insightsData && (
                      <div className="space-y-4">
                        <h4 className="text-lg font-semibold mb-3">{t('aiInsights.spendingHistoryTitle')}</h4>
                        {insightsData.data?.history && Array.isArray(insightsData.data.history) ? (
                          <div className="space-y-3">
                            {insightsData.data.history.map((week, index) => (
                              <div
                                key={index}
                                className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-medium-gray' : 'bg-white'}`}
                              >
                                <div className="flex justify-between items-center">
                                  <span className="font-medium">{t('aiInsights.week')} {week.weekNumber || index + 1}</span>
                                  <span className="text-purple-pastel font-bold">
                                    ${week.totalSpent?.toFixed(2) || '0.00'}
                                  </span>
                                </div>
                                <div className="text-sm text-gray-500 mt-1">
                                  {week.receiptCount || 0} {t('aiInsights.receipts')} • {t('aiInsights.top')}: {week.topCategory || 'N/A'}
                                </div>
                                {week.dateRange && (
                                  <div className="text-xs text-gray-400 mt-1">
                                    {new Date(week.dateRange.start).toLocaleDateString()} - {new Date(week.dateRange.end).toLocaleDateString()}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : insightsData.data?.weeklyData && Array.isArray(insightsData.data.weeklyData) ? (
                          <div className="space-y-3">
                            {insightsData.data.weeklyData.map((week, index) => (
                              <div
                                key={index}
                                className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-medium-gray' : 'bg-white'}`}
                              >
                                <div className="flex justify-between items-center">
                                  <span className="font-medium">Week {week.week || index + 1}</span>
                                  <span className="text-purple-pastel font-bold">
                                    ${week.totalSpent?.toFixed(2) || '0.00'}
                                  </span>
                                </div>
                                <div className="text-sm text-gray-500 mt-1">
                                  {week.receipts || week.receiptCount || 0} receipts
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-gray-500">
                            {t('aiInsights.noHistoryData') || 'No historical data available yet. Start tracking your receipts!'}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Back Button */}
                <div className="flex justify-between mt-6">
                  <button
                    onClick={handleBackToMenu}
                    className={`px-4 py-2 rounded-lg border ${
                      theme === 'dark'
                        ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                        : 'border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    ← {t('aiInsights.backToMenu')}
                  </button>
                  <button
                    onClick={() => {
                      setIsDialogOpen(false);
                      handleBackToMenu();
                    }}
                    className="px-4 py-2 rounded-lg bg-gradient-to-br from-purple-pastel to-light-pastel-purple text-white hover:shadow-lg"
                  >
                    {t('aiInsights.close')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
});

AIInsightsChat.displayName = 'AIInsightsChat';

export default AIInsightsChat;
