# 🔐 MediGuide Authentication System

A professional, standalone authentication module with Login, Signup, Forgot Password (OTP), and Reset Password features.

## 📁 Directory Structure

```
auth/                          # Backend (Node.js + Express)
├── routes/
│   ├── signup.js             # User registration
│   ├── login.js              # User login with JWT
│   ├── forgot.js             # OTP request
│   └── reset.js              # Password reset with OTP
├── db.js                      # MySQL connection pool
├── email.js                   # Nodemailer OTP email service
├── server.js                  # Express server
├── package.json
├── .env.example
└── schema.sql                 # Database schema

auth-ui/                       # Frontend (React + Vite)
├── Login.jsx                  # Login component
├── Signup.jsx                 # Sign up component
├── ForgotPassword.jsx         # OTP request component
├── ResetPassword.jsx          # Password reset component
├── main.jsx                   # Entry point
├── index.html
├── index.css
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── package.json
└── .env.example
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v16+)
- MySQL (local or remote)
- Gmail account with App Password (for OTP emails)

---

## 1️⃣ Backend Setup

### Step 1: Install Dependencies

```powershell
cd auth
npm install
```

### Step 2: Create MySQL Database

**Option A: Using GUI (MySQL Workbench)**
1. Open MySQL Workbench
2. Execute the SQL from `schema.sql`

**Option B: Using Command Line**
```bash
mysql -u root -p < schema.sql
```

### Step 3: Setup Environment Variables

Create `.env` file in `auth/` folder:

```env
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=mediguide_auth

# Email Configuration (Gmail)
# Get App Password: https://myaccount.google.com/apppasswords
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password-here

# JWT Secret (change in production!)
JWT_SECRET=your-super-secret-key-change-this-in-production

# Server Configuration
AUTH_PORT=5001
FRONTEND_URL=http://localhost:3001
```

### Step 4: Get Gmail App Password

1. Go to https://myaccount.google.com/apppasswords
2. Select "Mail" and "Windows Computer" (or your device)
3. Generate a new app password
4. Copy it to `.env` as `EMAIL_PASSWORD`

### Step 5: Start Backend Server

```powershell
npm run dev
```

Expected output:
```
✅ Database initialized successfully
🔐 Auth Server running on http://localhost:5001
📧 Make sure Gmail App Password is set in .env file
```

---

## 2️⃣ Frontend Setup

### Step 1: Install Dependencies

```powershell
cd auth-ui
npm install
```

### Step 2: Setup Environment Variables

Create `.env` file in `auth-ui/` folder:

```env
REACT_APP_API_URL=http://localhost:5001/auth
```

### Step 3: Start Frontend Dev Server

```powershell
npm run dev
```

Expected output:
```
VITE v5.0.0  ready in XXX ms

➜  Local:   http://localhost:3001/
```

---

## 📡 API Endpoints

All endpoints run on `http://localhost:5001/auth`

### 1. Sign Up
```
POST /signup
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123",
  "confirmPassword": "SecurePass123"
}

Response:
{
  "success": true,
  "message": "User registered successfully. Please log in."
}
```

### 2. Login
```
POST /login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123"
}

Response:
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

### 3. Forgot Password (Request OTP)
```
POST /forgot
Content-Type: application/json

{
  "email": "john@example.com"
}

Response:
{
  "success": true,
  "message": "OTP sent successfully to your email"
}
```

### 4. Reset Password
```
POST /reset
Content-Type: application/json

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

## 🧪 Testing the System

### Test User Registration
1. Open http://localhost:3001/signup
2. Fill in the form with:
   - Name: John Doe
   - Email: john@example.com
   - Password: SecurePass123
3. Click "Sign Up"
4. Should see success message

### Test Login
1. Open http://localhost:3001/login
2. Enter:
   - Email: john@example.com
   - Password: SecurePass123
3. Click "Login"
4. Should redirect to `/dashboard`

### Test Forgot Password (OTP)
1. Open http://localhost:3001/forgot-password
2. Enter email: john@example.com
3. Check email inbox for OTP
4. Enter OTP and new password
5. Password should be reset

---

## 🔒 Security Features

✅ **Password Hashing**: bcrypt with 10 salt rounds  
✅ **JWT Authentication**: 7-day expiry  
✅ **OTP Verification**: 6-digit code with 10-min expiry  
✅ **Email Validation**: RFC 5322 compliant  
✅ **CORS Protection**: Configured for frontend only  
✅ **SQL Injection Prevention**: Parameterized queries  
✅ **Password Requirements**: Min 8 characters  

---

## 🗄️ Database Schema

```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  reset_code VARCHAR(6),
  reset_code_expiry DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_email (email),
  KEY idx_reset_code (reset_code)
);
```

---

## 🛠️ Troubleshooting

### ❌ "OTP email not sending"
- Check Gmail App Password in `.env`
- Enable "Less secure app access" if not using App Password
- Check `AUTH_PORT` firewall settings

### ❌ "Database connection error"
- Verify MySQL is running: `mysql -u root -p` 
- Check DB credentials in `.env`
- Ensure `mediguide_auth` database exists

### ❌ "Frontend can't reach backend"
- Check if backend server is running on port 5001
- Verify `REACT_APP_API_URL` in frontend `.env`
- Check CORS settings in `server.js`

### ❌ "Token error on login"
- Clear browser cookies/localStorage
- Restart both frontend and backend servers
- Check JWT_SECRET in `.env`

---

## 📦 Deployment

### Backend Deployment (Heroku Example)
```powershell
cd auth
heroku create mediguide-auth
git push heroku main
heroku config:set DB_HOST=your-db-host
heroku config:set DB_USER=your-db-user
heroku config:set DB_PASSWORD=your-db-password
heroku config:set EMAIL_USER=your-email@gmail.com
heroku config:set EMAIL_PASSWORD=your-app-password
```

### Frontend Deployment (Vercel Example)
```powershell
cd auth-ui
npm install -g vercel
vercel
```

---

## 📝 Important Notes

⚠️ **Never commit `.env` files to Git**  
⚠️ **Change `JWT_SECRET` in production**  
⚠️ **Use HTTPS in production**  
⚠️ **Store sensitive credentials in environment variables**  
⚠️ **This system runs independently - no modifications to your main project**  

---

## 🤝 Support

For issues or questions, check:
- Backend logs: `npm run dev` output
- Frontend console: Browser DevTools
- Network requests: Browser Network tab
- Database: `SELECT * FROM users;`

---

## 📄 License

This authentication system is standalone and does not modify your main MediGuide project.
