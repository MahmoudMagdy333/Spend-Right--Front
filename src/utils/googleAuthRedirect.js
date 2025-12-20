// Alternative OAuth implementation using redirect flow instead of popup
// This is more reliable and works in all browsers

export const googleAuthRedirect = async () => {
  // Try runtime client id from backend first, fallback to Vite env var
  let clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  const authBase = import.meta.env.VITE_AUTH_URL || 'https://spend-right-backend.vercel.app/api/v9/auth';

  try {
    const res = await fetch(`${authBase}/config`);
    if (res.ok) {
      const json = await res.json();
      if (json.googleClientId) clientId = json.googleClientId;
    }
  } catch (e) {
    // ignore
  }

  if (!clientId) {
    throw new Error('Google client ID not configured');
  }

  const redirectUri = `${authBase}/google/callback`;
  const scope = 'email profile';

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=offline&prompt=consent`;

  window.location.href = authUrl;
};

// Handle the callback
export const handleGoogleCallback = async (code) => {
  try {
    // Send authorization code to backend
    const response = await fetch(`${import.meta.env.VITE_AUTH_URL || 'https://spend-right-backend.vercel.app/api/v9/auth'}/google/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code })
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error handling Google callback:', error);
    throw error;
  }
};
