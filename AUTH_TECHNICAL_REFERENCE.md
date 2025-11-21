# 🔐 Auth System - Technical Reference

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Browser (Port 3001)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │   Login.jsx  │  │ Signup.jsx   │  │ ForgotPwd    │       │
│  │              │  │              │  │ .jsx         │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└────────────┬────────────────────────────────────────────────┘
             │ Axios API Calls (CORS)
             ▼
┌─────────────────────────────────────────────────────────────┐
│           Express.js Server (Port 5001)                      │
│  ┌────────────────────────────────────────────────────┐    │
│  │            Routes                                  │    │
│  │ POST /signup    → hash pwd → save to DB            │    │
│  │ POST /login     → verify pwd → send JWT            │    │
│  │ POST /forgot    → generate OTP → send email        │    │
│  │ POST /reset     → verify OTP → update pwd          │    │
│  └────────────────────────────────────────────────────┘    │
└────────────┬────────────────────────────────────────────────┘
             │
      ┌──────┴──────┬──────────────┐
      ▼             ▼              ▼
   MySQL      Nodemailer      bcrypt/JWT
  Database    Gmail SMTP      Security
```

---

## 🔑 Key Technologies

| Component | Technology | Version |
|-----------|-----------|---------|
| Backend Framework | Express.js | 4.18.2 |
| Frontend Framework | React | 18.2.0 |
| Build Tool | Vite | 5.0.8 |
| Database | MySQL | 8.0+ |
| Password Hashing | bcrypt | 5.1.1 |
| Authentication | JWT | 9.1.2 |
| Email Service | Nodemailer | 6.9.7 |
| Styling | Tailwind CSS | 3.3.6 |

---

## 🔐 Security Implementation

### Password Hashing
```javascript
// bcrypt with 10 salt rounds
const hashedPassword = await bcrypt.hash(password, 10);
```

### JWT Token
```javascript
const token = jwt.sign(
  { id: user.id, email: user.email, name: user.name },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);
```

### OTP Generation
```javascript
const otp = Math.floor(100000 + Math.random() * 900000).toString();
// 6-digit code with 10-minute expiry
```

### SQL Injection Prevention
```javascript
// Using parameterized queries
await pool.query(
  'SELECT * FROM users WHERE email = ?',
  [email]  // Parameters are escaped automatically
);
```

---

## 📋 Request/Response Formats

### Sign Up Request
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123",
  "confirmPassword": "SecurePass123"
}
```

**Validation Rules:**
- Name: Required, string
- Email: Required, valid email format
- Password: Min 8 chars, must match confirmPassword
- Password cannot be used in next 3 sign ups (optional enhancement)

---

### Login Request
```json
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

**Response (Error):**
```json
{
  "error": "Invalid email or password"
}
```

---

### Forgot Password Flow

**Step 1: Request OTP**
```json
POST /forgot
{ "email": "john@example.com" }

Response:
{
  "success": true,
  "message": "OTP sent successfully to your email"
}
```

**Email Template:**
```
Subject: Password Reset OTP - MediGuide

🔐 Password Reset Request

Hi there,

We received a request to reset your password. Use the OTP below to proceed:

    123456

⏱️ This OTP is valid for 10 minutes.

If you didn't request this, please ignore this email.

© 2025 MediGuide. All rights reserved.
```

---

**Step 2: Reset Password**
```json
POST /reset
{
  "email": "john@example.com",
  "otp": "123456",
  "newPassword": "NewPassword456",
  "confirmPassword": "NewPassword456"
}

Response:
{
  "success": true,
  "message": "Password reset successfully. Please log in."
}
```

---

## 🗄️ Database Queries

### Create User
```sql
INSERT INTO users (name, email, password)
VALUES ('John Doe', 'john@example.com', '$2b$10$...');
```

### Verify User Login
```sql
SELECT id, name, email, password FROM users
WHERE email = 'john@example.com';
```

### Store OTP
```sql
UPDATE users
SET reset_code = '123456',
    reset_code_expiry = DATE_ADD(NOW(), INTERVAL 10 MINUTE)
WHERE email = 'john@example.com';
```

### Reset Password
```sql
UPDATE users
SET password = '$2b$10$...',
    reset_code = NULL,
    reset_code_expiry = NULL
WHERE email = 'john@example.com';
```

---

## 🚦 Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| 200 | OK | Login successful |
| 201 | Created | User registered |
| 400 | Bad Request | Missing fields |
| 401 | Unauthorized | Wrong password |
| 409 | Conflict | Email already exists |
| 500 | Server Error | Database error |

---

## 🔄 User Flow Diagrams

### Sign Up Flow
```
1. User submits form
   ├─ Validate fields
   ├─ Check email not exists
   ├─ Hash password
   ├─ Save to database
   └─ Show success → Redirect to login
```

### Login Flow
```
1. User submits credentials
   ├─ Check email exists
   ├─ Verify password match
   ├─ Generate JWT token
   ├─ Save token to localStorage
   └─ Redirect to dashboard
```

### Forgot Password Flow
```
1. User enters email
   ├─ Generate 6-digit OTP
   ├─ Set 10-min expiry
   ├─ Store in database
   ├─ Send OTP via email
   └─ Wait for OTP submission

2. User submits OTP + new password
   ├─ Verify OTP matches
   ├─ Verify OTP not expired
   ├─ Hash new password
   ├─ Update database
   ├─ Clear OTP
   └─ Redirect to login
```

---

## 🌍 Environment Variables Explained

| Variable | Purpose | Example |
|----------|---------|---------|
| DB_HOST | MySQL server address | localhost |
| DB_USER | MySQL username | root |
| DB_PASSWORD | MySQL password | mypassword |
| DB_NAME | Database name | mediguide_auth |
| EMAIL_USER | Gmail address | your@gmail.com |
| EMAIL_PASSWORD | Gmail App Password | abcd efgh ijkl mnop |
| JWT_SECRET | Token signing key | my-secret-key |
| AUTH_PORT | Backend server port | 5001 |
| FRONTEND_URL | Frontend address for CORS | http://localhost:3001 |
| REACT_APP_API_URL | Backend API URL | http://localhost:5001/auth |

---

## 📊 Performance Considerations

### Database Indexes
```sql
-- Email lookups (most common operation)
KEY idx_email (email)

-- OTP verification lookups
KEY idx_reset_code (reset_code)
```

### Connection Pooling
```javascript
const pool = mysql.createPool({
  connectionLimit: 10,  // Max 10 concurrent connections
  queueLimit: 0         // Unlimited queue
});
```

### JWT Token Size
- Average: ~200 bytes
- Stored in: localStorage
- Sent in: Authorization header

---

## 🧪 Testing Checklist

- [ ] Sign up with valid credentials
- [ ] Sign up with existing email (should fail)
- [ ] Sign up with mismatched passwords (should fail)
- [ ] Sign up with weak password (should fail)
- [ ] Login with correct credentials
- [ ] Login with wrong password (should fail)
- [ ] Login with non-existent email (should fail)
- [ ] Request OTP for valid email
- [ ] Receive OTP in email within 30 seconds
- [ ] Reset password with valid OTP
- [ ] Reset password with invalid OTP (should fail)
- [ ] Reset password after OTP expires (should fail)
- [ ] Login with new password after reset

---

## 🐛 Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| CORS error | Frontend URL not in CORS | Update FRONTEND_URL in .env |
| Email not sending | Gmail auth failed | Use App Password, not regular password |
| OTP mismatch | Wrong OTP format | Ensure 6 digits |
| Database error | Connection failed | Verify MySQL running and credentials |
| JWT expired | Token > 7 days old | Re-login to get new token |
| Port conflict | 5001 or 3001 in use | Change AUTH_PORT or React port in vite.config.js |

---

## 📈 Scalability Enhancements

1. **Rate Limiting** - Prevent brute force attacks
2. **Two-Factor Authentication** - SMS/TOTP support
3. **Social Auth** - Google/GitHub login
4. **Session Management** - Multiple device login
5. **Password History** - Prevent reusing old passwords
6. **Login Notifications** - Email on new login
7. **Device Tracking** - Show login history
8. **Redis Cache** - OTP caching for faster verification

---

## 📚 References

- Express.js: https://expressjs.com/
- React: https://react.dev/
- Vite: https://vitejs.dev/
- bcrypt: https://www.npmjs.com/package/bcrypt
- JWT: https://jwt.io/
- Nodemailer: https://nodemailer.com/
- Tailwind CSS: https://tailwindcss.com/
- MySQL: https://www.mysql.com/

---

**This is a standalone system that does not modify your main MediGuide project. All code is contained within `/auth` and `/auth-ui` folders.**
