// REMOVED — archived to `archive/removed-tests/frontend/testConnection.js` on 2025-12-14
// Original test moved as part of cleanup

import { authService } from './services/auth.service';
import { receiptService } from './services/receipt.service';

export const testConnection = async () => {
  console.log('🔍 Testing Backend Connection...');
  const backendUrl = import.meta.env.VITE_API_URL || 'https://spend-right-backend.vercel.app/api/v1';
  console.log('Backend URL:', backendUrl);
  
  try {
    // Test if backend is responding
    console.log('\n1️⃣ Testing backend availability...');
    const response = await fetch(`${backendUrl}/subscriptions/plans`);
    if (response.ok) {
      console.log('✅ Backend is running and accessible!');
    } else {
      console.error('❌ Backend responded with error:', response.status);
    }
  } catch (error) {
    console.error('❌ Cannot connect to backend. Make sure it\'s running on port 3000');
    console.error('Error:', error.message);
    return;
  }

  // Test authentication check
  console.log('\n2️⃣ Testing authentication status...');
  const isAuth = authService.isAuthenticated();
  console.log('Is Authenticated:', isAuth);
  
  if (isAuth) {
    const user = authService.getStoredUser();
    console.log('Current User:', user);
    
    try {
      console.log('\n3️⃣ Testing authenticated API call (receipts)...');
      const receipts = await receiptService.getReceipts({ limit: 5 });
      console.log('✅ Successfully fetched receipts:', receipts);
    } catch (error) {
      console.error('❌ Failed to fetch receipts:', error.response?.data || error.message);
    }
  } else {
    console.log('⚠️  Not logged in. Please login to test authenticated endpoints.');
  }
  
  console.log('\n✨ Connection test complete!');
};

// Auto-run test in development
if (import.meta.env.DEV) {
  console.log('🚀 Development mode detected. Run testConnection() in console to test API.');
  // Expose to window for manual testing
  window.testConnection = testConnection;
}
