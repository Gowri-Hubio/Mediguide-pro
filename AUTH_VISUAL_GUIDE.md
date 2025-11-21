# 🎨 Authentication System - Visual Guide & Walkthrough

## 📊 System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER BROWSER                                 │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │              React Frontend (Port 3001)                    │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │    │
│  │  │   Login      │  │   Signup     │  │   Forgot     │    │    │
│  │  │              │  │              │  │   Password   │    │    │
│  │  │  [form]      │  │  [form]      │  │   [form]     │    │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘    │    │
│  └────────────────────────────────────────────────────────────┘    │
└────────────┬─────────────────────────────────────────────────────────┘
             │
             │ HTTPS Request (CORS Enabled)
             │ axios.post('/auth/login', {...})
             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      EXPRESS.JS SERVER                               │
│                        (Port 5001)                                   │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                 API Routes                                 │    │
│  │                                                            │    │
│  │  POST /signup  ────────┬────────────────────────────┐    │    │
│  │                         │                            │    │    │
│  │  POST /login   ─────────┼────────────────────────────┼────┐   │    │
│  │                         │                            │    │   │    │
│  │  POST /forgot  ─────────┼────────────────────────────┼────┼───┼─┐  │
│  │                         │                            │    │   │ │  │
│  │  POST /reset   ─────────┴────────────────────────────┴────┴───┴─┘  │
│  └────────────────────────────────────────────────────────────┘    │
└─────┬───────────────────┬─────────────────┬──────────────────────────┘
      │                   │                 │
      ▼                   ▼                 ▼
  ┌────────────┐   ┌──────────────┐   ┌──────────────┐
  │  MySQL DB  │   │  Nodemailer  │   │ bcrypt/JWT   │
  │            │   │              │   │              │
  │ users      │   │ Gmail SMTP   │   │ Encryption   │
  │ table      │   │              │   │              │
  └────────────┘   └──────────────┘   └──────────────┘
```

---

## 🔄 User Registration Flow

```
START
  │
  ├─ User clicks "Sign Up"
  │
  ├─ Form validates input
  │  ├─ Name required?
  │  ├─ Valid email format?
  │  ├─ Password ≥ 8 chars?
  │  └─ Passwords match?
  │
  ├─ If invalid: Show error → WAIT
  │
  ├─ POST to /signup with {name, email, password}
  │
  ├─ Backend checks if email exists
  │  ├─ YES → Return 409 error → SHOW ERROR
  │  └─ NO → Continue
  │
  ├─ Hash password with bcrypt
  │
  ├─ Insert user into MySQL
  │
  ├─ Return success message
  │
  ├─ Frontend redirects to login after 2 seconds
  │
  └─ END: User at login page ready to login
```

---

## 🔐 Login Flow

```
START
  │
  ├─ User enters email & password
  │
  ├─ Form validation
  │  └─ Both fields required?
  │
  ├─ POST to /login with {email, password}
  │
  ├─ Backend queries: SELECT user WHERE email = ?
  │
  ├─ Email found?
  │  ├─ NO → Return 401 error → SHOW "Invalid credentials"
  │  └─ YES → Continue
  │
  ├─ Compare entered password with stored hash
  │  ├─ NO MATCH → Return 401 → SHOW "Invalid credentials"
  │  └─ MATCH → Continue
  │
  ├─ Generate JWT token (expires in 7 days)
  │  └─ Token contains: {id, email, name}
  │
  ├─ Return token + user info
  │
  ├─ Frontend saves token to localStorage
  │
  ├─ Redirect to /dashboard (or your app)
  │
  └─ END: User logged in and authenticated
```

---

## 📧 Forgot Password (OTP) Flow

```
STEP 1: REQUEST OTP
────────────────────

START
  │
  ├─ User clicks "Forgot Password"
  │
  ├─ User enters email address
  │
  ├─ POST to /forgot with {email}
  │
  ├─ Backend checks if email exists
  │  ├─ NO → Return 200 "If email exists, OTP sent" (security)
  │  └─ YES → Continue
  │
  ├─ Generate random 6-digit OTP
  │  └─ Example: 123456
  │
  ├─ Set expiry time to NOW + 10 minutes
  │
  ├─ Store in database:
  │  └─ UPDATE users SET reset_code='123456', reset_code_expiry=...
  │
  ├─ Send email via Nodemailer/Gmail
  │  └─ Email contains OTP in HTML template
  │
  ├─ Return success message
  │
  ├─ Frontend shows: "Check your email" message
  │
  └─ Timer starts: "OTP expires in 10:00"


STEP 2: VERIFY OTP & RESET PASSWORD
────────────────────────────────────

START
  │
  ├─ User receives OTP email
  │
  ├─ User enters OTP (6 digits) and new password
  │
  ├─ Form validation
  │  ├─ OTP is 6 digits?
  │  ├─ Password ≥ 8 chars?
  │  └─ Passwords match?
  │
  ├─ POST to /reset with {email, otp, newPassword}
  │
  ├─ Backend queries user by email
  │
  ├─ Check: Is OTP correct?
  │  ├─ NO → Return 401 "Invalid OTP" → SHOW ERROR
  │  └─ YES → Continue
  │
  ├─ Check: Is OTP expired?
  │  ├─ YES (> 10 min) → Return 401 "OTP expired"
  │  └─ NO → Continue
  │
  ├─ Hash new password with bcrypt
  │
  ├─ Update database:
  │  ├─ SET password = new_hash
  │  ├─ SET reset_code = NULL
  │  └─ SET reset_code_expiry = NULL
  │
  ├─ Return success message
  │
  ├─ Frontend redirects to login
  │
  └─ END: User logs in with new password
```

---

## 🛡️ Security Checkpoints

```
┌─────────────────────────────────────────────────────────┐
│        SECURITY CHECK AT EACH STEP                      │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  SIGN UP                                                │
│  ├─ Password length: min 8 characters                  │
│  ├─ Email uniqueness: check database                   │
│  └─ Hashing: bcrypt 10 rounds                          │
│                                                         │
│  LOGIN                                                  │
│  ├─ Email exists: query database                       │
│  ├─ Password match: bcrypt.compare()                   │
│  ├─ Token generation: JWT with secret                  │
│  └─ Token storage: localStorage (SECURE)              │
│                                                         │
│  FORGOT PASSWORD                                        │
│  ├─ OTP generation: random 6 digits                    │
│  ├─ OTP storage: hashed in database                    │
│  ├─ OTP expiry: 10 minutes only                        │
│  └─ Email validation: Nodemailer                       │
│                                                         │
│  RESET PASSWORD                                         │
│  ├─ OTP verification: exact match                      │
│  ├─ Expiry check: timestamp comparison                 │
│  ├─ New password hashing: bcrypt 10 rounds            │
│  └─ Cleanup: clear OTP after reset                     │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 📱 UI Mockup

### Login Page
```
┌─────────────────────────────────────┐
│                                     │
│    🔐 Login                         │
│    Welcome to MediGuide             │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ Email                       │   │
│  │ [____________________]      │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ Password                    │   │
│  │ [____________________] 👁️   │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ [ Login ]                   │   │
│  └─────────────────────────────┘   │
│                                     │
│  Forgot Password?                   │
│  Don't have account? Sign up        │
│                                     │
└─────────────────────────────────────┘
```

### Forgot Password Page
```
┌─────────────────────────────────────┐
│                                     │
│    🔑 Reset Password                │
│    Enter your email to get OTP      │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ Email                       │   │
│  │ [____________________]      │   │
│  └─────────────────────────────┘   │
│                                     │
│  ⏱️ OTP expires in: 9:45            │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ OTP (6 digits)              │   │
│  │ [_ _ _ _ _ _]               │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ New Password                │   │
│  │ [____________________] 👁️   │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ [ Reset Password ]          │   │
│  └─────────────────────────────┘   │
│                                     │
└─────────────────────────────────────┘
```

---

## 📊 Database Entity Relationship

```
┌──────────────────────────────────────┐
│         USERS TABLE                  │
├──────────────────────────────────────┤
│ id              INT (Primary Key)    │
├──────────────────────────────────────┤
│ name            VARCHAR(255)         │
│ email           VARCHAR(255) UNIQUE  │
│ password        VARCHAR(255)         │
│ reset_code      VARCHAR(6)           │
│ reset_code_expiry DATETIME           │
│ created_at      TIMESTAMP            │
│ updated_at      TIMESTAMP            │
├──────────────────────────────────────┤
│ Indexes:                             │
│ - PRIMARY KEY (id)                   │
│ - UNIQUE (email)                     │
│ - INDEX (email)                      │
│ - INDEX (reset_code)                 │
└──────────────────────────────────────┘
```

---

## 🔢 Example Data Flow

### Sign Up Request
```json
REQUEST:
POST http://localhost:5001/auth/signup
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123",
  "confirmPassword": "SecurePass123"
}

BACKEND PROCESS:
1. Validate inputs ✓
2. Check email not exists ✓
3. Hash: "SecurePass123" → "$2b$10$H9dqH..."
4. Insert into users table
5. Return success

RESPONSE:
{
  "success": true,
  "message": "User registered successfully"
}
```

### Login Request
```json
REQUEST:
POST http://localhost:5001/auth/login
{
  "email": "john@example.com",
  "password": "SecurePass123"
}

BACKEND PROCESS:
1. Find user by email ✓
2. Get stored hash: "$2b$10$H9dqH..."
3. Compare password with hash ✓
4. Generate JWT: eyJhbGciOiJ...
5. Return token

RESPONSE:
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

---

## 📧 Email Template Preview

```
┌─────────────────────────────────────────┐
│                                         │
│  From: noreply@mediguide.com            │
│  To: john@example.com                   │
│  Subject: Password Reset OTP - MediGuide│
│                                         │
├─────────────────────────────────────────┤
│                                         │
│  🔐 Password Reset Request              │
│                                         │
│  Hi there,                              │
│                                         │
│  We received a request to reset your    │
│  password. Use the OTP below to proceed:│
│                                         │
│  ┌────────────────────────────────┐   │
│  │    123456                      │   │
│  └────────────────────────────────┘   │
│                                         │
│  ⏱️ This OTP is valid for 10 minutes.  │
│                                         │
│  If you didn't request this, please     │
│  ignore this email.                     │
│                                         │
│  © 2025 MediGuide. All rights reserved. │
│                                         │
└─────────────────────────────────────────┘
```

---

## ✨ Status Indicators

```
SUCCESS STATES:
✅ "User registered successfully. Please log in."
✅ "Login successful"
✅ "OTP sent successfully to your email"
✅ "Password reset successfully. Please log in."

ERROR STATES:
❌ "All fields are required"
❌ "Passwords do not match"
❌ "Password must be at least 8 characters"
❌ "Email already registered"
❌ "Invalid email or password"
❌ "Invalid OTP"
❌ "OTP has expired"
❌ "Internal server error"
```

---

## 🎯 Key Integration Points

```
Your Main App
    │
    ├─ Login Page
    │  └─ Redirect to: http://localhost:3001/login
    │
    ├─ User Authentication
    │  └─ Store JWT token from /login response
    │
    ├─ Protected Routes
    │  └─ Check token in localStorage before access
    │
    └─ Logout
       └─ Remove token from localStorage
```

---

**This visual guide helps understand the complete authentication flow and architecture.**
