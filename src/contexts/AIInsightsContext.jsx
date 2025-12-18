import React, { createContext, useContext, useRef } from 'react';

const AIInsightsContext = createContext(null);

export const AIInsightsProvider = ({ children }) => {
  const insightsRef = useRef(null);

  const openInsights = () => {
    if (insightsRef.current) {
      insightsRef.current.openDialog();
    }
  };

  const openWeeklyInsights = () => {
    if (insightsRef.current) {
      insightsRef.current.openWeeklyInsights();
    }
  };

  return (
    <AIInsightsContext.Provider value={{ insightsRef, openInsights, openWeeklyInsights }}>
      {children}
    </AIInsightsContext.Provider>
  );
};

export const useAIInsights = () => {
  const context = useContext(AIInsightsContext);
  if (!context) {
    throw new Error('useAIInsights must be used within AIInsightsProvider');
  }
  return context;
};
