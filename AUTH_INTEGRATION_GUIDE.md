# 🔗 Integration Guide - Auth System with Your Main App

## Overview

This guide shows how to integrate the standalone authentication system with your main MediGuide application.

---

## 📌 Architecture

```
Your MediGuide App (Port 3000)
    │
    ├─ User not logged in?
    │  └─ Redirect to Auth System (Port 3001)
    │
    ├─ Get JWT token from Auth System
    │  └─ Store in localStorage
    │
    ├─ Include token in all API calls
    │  └─ Authorization header
    │
    ├─ Protected routes check token
    │  └─ If valid, allow access
    │  └─ If invalid, redirect to login
    │
    └─ Logout clears token
       └─ Redirect to auth system
```

---

## 🔑 Step 1: Redirect to Auth System

### Option A: Redirect on App Load
```javascript
// In your main app's layout.tsx or App.jsx
import { useEffect } from 'react';

export default function App() {
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      // Not logged in, redirect to auth system
      window.location.href = 'http://localhost:3001/login';
    }
  }, []);

  return (
    <div>
      {/* Your app content */}
    </div>
  );
}
```

### Option B: Login Link
```jsx
<a href="http://localhost:3001/login">
  Login
</a>
```

---

## 🎯 Step 2: Capture Token After Login

The auth system will redirect to your app with the token. Capture it:

```javascript
// In your main app
useEffect(() => {
  // Check if redirected from auth system
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');
  
  if (token) {
    // Save token
    localStorage.setItem('authToken', token);
    
    // Save user info (if provided)
    const user = urlParams.get('user');
    if (user) {
      localStorage.setItem('user', user);
    }
    
    // Clear URL params
    window.history.replaceState({}, document.title, window.location.pathname);
    
    // Update auth state in your app
    setIsLoggedIn(true);
  }
}, []);
```

---

## 📡 Step 3: Use Token in API Calls

### With Axios
```javascript
import axios from 'axios';

// Create axios instance with default token
const apiClient = axios.create({
  baseURL: 'http://localhost:3000/api'
});

// Add token to all requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Use in your app
const response = await apiClient.get('/users/profile');
```

### With Fetch API
```javascript
const token = localStorage.getItem('authToken');

const response = await fetch('http://localhost:3000/api/users/profile', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

### With Next.js Server Components
```javascript
// src/lib/auth.ts
export function getAuthToken() {
  // Server-side: get token from cookies or session
  const token = cookies().get('authToken')?.value;
  return token;
}

// Use in server component
import { getAuthToken } from '@/lib/auth';

export default async function Dashboard() {
  const token = getAuthToken();
  
  const response = await fetch('http://localhost:3000/api/dashboard', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
}
```

---

## 🔐 Step 4: Protect Routes

### Option A: React Router Guard
```javascript
import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('authToken');
  
  if (!token) {
    return <Navigate to="http://localhost:3001/login" />;
  }
  
  return children;
}

// Use in routes
<Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  }
/>
```

### Option B: Next.js Middleware
```javascript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('authToken')?.value;
  
  // Protected paths
  const protectedPaths = ['/dashboard', '/profile', '/settings'];
  const isProtected = protectedPaths.some(path => 
    request.nextUrl.pathname.startsWith(path)
  );
  
  if (isProtected && !token) {
    return NextResponse.redirect(new URL('/login', 'http://localhost:3001'));
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
```

### Option C: Custom Hook
```javascript
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');
    
    if (!token) {
      navigate('http://localhost:3001/login');
    } else {
      setIsAuthenticated(true);
      setUser(JSON.parse(user));
    }
  }, []);
  
  return { isAuthenticated, user };
}

// Use in component
function Dashboard() {
  const { isAuthenticated, user } = useAuth();
  
  if (!isAuthenticated) {
    return <div>Loading...</div>;
  }
  
  return (
    <div>
      Welcome, {user?.name}!
    </div>
  );
}
```

---

## 🚪 Step 5: Logout Functionality

```javascript
function logout() {
  // Clear token
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
  
  // Optional: Revoke token on backend
  axios.post('http://localhost:5001/auth/logout');
  
  // Redirect to login
  window.location.href = 'http://localhost:3001/login';
}
```

---

## 🔄 Full Integration Example (React)

```jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// Setup axios interceptor
const api = axios.create({
  baseURL: 'http://localhost:3000/api'
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('authToken');
      window.location.href = 'http://localhost:3001/login';
    }
    return Promise.reject(error);
  }
);

// App component
function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    
    if (!token) {
      window.location.href = 'http://localhost:3001/login';
      return;
    }
    
    // Verify token is valid
    api.get('/users/me')
      .then(response => {
        setUser(response.data);
        setLoading(false);
      })
      .catch(() => {
        localStorage.removeItem('authToken');
        window.location.href = 'http://localhost:3001/login';
      });
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <header>
        <h1>Welcome, {user?.name}</h1>
        <button onClick={() => {
          localStorage.removeItem('authToken');
          window.location.href = 'http://localhost:3001/login';
        }}>
          Logout
        </button>
      </header>
      
      <main>
        {/* Your app content */}
      </main>
    </div>
  );
}

export default App;
```

---

## 📱 Step 6: Update Auth System Redirect

Edit `/auth-ui/Login.jsx` to redirect to your app after login:

```javascript
// After successful login, instead of /dashboard
setTimeout(() => {
  // Redirect to your main app
  window.location.href = 'http://localhost:3000/dashboard?token=' + response.data.token;
}, 1500);
```

Or use callback parameter:

```javascript
// Login page accepts callback
const params = new URLSearchParams(window.location.search);
const redirectTo = params.get('redirect') || 'http://localhost:3000/dashboard';

setTimeout(() => {
  window.location.href = redirectTo + '?token=' + response.data.token;
}, 1500);
```

---

## 🛡️ Security Best Practices

### ✅ DO
```javascript
// Store token in httpOnly cookie (secure)
axios.post('/auth/login').then(response => {
  // Assume server sets httpOnly cookie
  // No need to manage token manually
});

// Use HTTPS in production
const API_URL = process.env.NODE_ENV === 'production' 
  ? 'https://api.yourdomain.com'
  : 'http://localhost:5001';

// Validate token expiry
if (isTokenExpired(token)) {
  // Refresh token or redirect to login
}

// Use CORS properly
// Only allow your domains
```

### ❌ DON'T
```javascript
// Don't store sensitive data in localStorage
localStorage.setItem('password', password); // ❌

// Don't expose token in URL in production
window.location.href = `...?token=${token}`; // ❌

// Don't skip HTTPS in production
const API_URL = 'http://api.yourdomain.com'; // ❌

// Don't cache sensitive data
cache: 'no-store' // Use this for auth endpoints
```

---

## 🔄 Token Refresh (Optional Enhancement)

```javascript
// Create refresh token endpoint
// In /auth/routes/refresh.js
router.post('/refresh', (req, res) => {
  // Verify refresh token
  // Generate new JWT
  // Return new token
});

// In your app
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const response = await axios.post('http://localhost:5001/auth/refresh');
        const newToken = response.data.token;
        localStorage.setItem('authToken', newToken);
        
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, redirect to login
        localStorage.removeItem('authToken');
        window.location.href = 'http://localhost:3001/login';
      }
    }
    
    return Promise.reject(error);
  }
);
```

---

## 🔗 Environment Configuration

### Development
```env
REACT_APP_AUTH_URL=http://localhost:3001
REACT_APP_API_URL=http://localhost:3000/api
REACT_APP_AUTH_API=http://localhost:5001/auth
```

### Production
```env
REACT_APP_AUTH_URL=https://auth.yourdomain.com
REACT_APP_API_URL=https://api.yourdomain.com
REACT_APP_AUTH_API=https://auth-api.yourdomain.com
```

---

## 📊 Integration Checklist

- [ ] Auth system running on port 3001
- [ ] Your app running on port 3000
- [ ] Backend running on port 5001
- [ ] Token stored in localStorage
- [ ] Axios interceptor configured
- [ ] Protected routes set up
- [ ] Logout functionality working
- [ ] Token refresh (optional) implemented
- [ ] Error handling for expired tokens
- [ ] Redirect after login configured
- [ ] CORS headers configured
- [ ] Environment variables set

---

## 🐛 Debugging Integration

```javascript
// Check token
console.log('Token:', localStorage.getItem('authToken'));

// Check user
console.log('User:', JSON.parse(localStorage.getItem('user')));

// Test API call
fetch('http://localhost:5001/auth/health')
  .then(r => r.json())
  .then(console.log);

// Check CORS
// Open Network tab in DevTools
// Look for CORS errors
```

---

## 🚀 Deployment Integration

### Backend routes need to know frontend URLs:

```javascript
// server.js
app.use(cors({
  origin: [
    'http://localhost:3000',      // Dev: your app
    'http://localhost:3001',      // Dev: auth system
    'https://yourdomain.com',     // Prod: your app
    'https://auth.yourdomain.com' // Prod: auth system
  ],
  credentials: true
}));
```

---

## ✨ Advanced: Single Sign-On (SSO)

```javascript
// After user logs in to auth system
// Pass token to all connected apps

function broadcastLogin(token, user) {
  // Post message to all app iframes/windows
  window.postMessage({
    type: 'LOGIN',
    token: token,
    user: user
  }, '*');
}

// In your app
window.addEventListener('message', (event) => {
  if (event.data.type === 'LOGIN') {
    localStorage.setItem('authToken', event.data.token);
    localStorage.setItem('user', JSON.stringify(event.data.user));
    // Update app state
  }
});
```

---

## 📞 Integration Support

Issues? Check:
1. **Ports correct?** (3000, 3001, 5001)
2. **CORS enabled?** Check backend
3. **Token stored?** Check localStorage
4. **Redirect working?** Check URLs
5. **API calls?** Check Authorization header

See `AUTH_QUICK_COMMANDS.md` for debugging commands.

---

**Your authentication system is now fully integrated! 🚀**
