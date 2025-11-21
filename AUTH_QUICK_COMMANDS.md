# 🚀 Quick Commands Reference

## Backend Commands

```powershell
# Navigate to backend
cd auth

# Install dependencies
npm install

# Start development server (with hot reload)
npm run dev

# Start production server
npm start

# Install specific packages
npm install bcrypt jsonwebtoken nodemailer mysql2
```

---

## Frontend Commands

```powershell
# Navigate to frontend
cd auth-ui

# Install dependencies
npm install

# Start development server (Vite - port 3001)
npm run dev

# Build for production
npm build

# Preview production build
npm preview

# Install specific packages
npm install react-router-dom axios
```

---

## Database Commands

```bash
# Login to MySQL
mysql -u root -p

# Create database
CREATE DATABASE mediguide_auth;

# Use database
USE mediguide_auth;

# Run schema file
mysql -u root -p mediguide_auth < schema.sql

# Check users table
SELECT * FROM users;

# Delete all users (for testing)
DELETE FROM users;

# Check database size
SELECT TABLE_NAME, ROUND(((data_length + index_length) / 1024 / 1024), 2) AS size_mb 
FROM information_schema.tables 
WHERE TABLE_SCHEMA = 'mediguide_auth';
```

---

## Environment Setup

```powershell
# Backend - Copy .env.example to .env
Copy-Item auth\.env.example auth\.env

# Frontend - Copy .env.example to .env
Copy-Item auth-ui\.env.example auth-ui\.env
```

---

## Development Workflow

```powershell
# Terminal 1 - Backend
cd auth
npm run dev

# Terminal 2 - Frontend
cd auth-ui
npm run dev

# Terminal 3 - (Optional) Monitor database
mysql -u root -p mediguide_auth
WATCH SELECT * FROM users;
```

---

## Testing API Endpoints

### Using curl (Windows PowerShell)

```powershell
# Sign Up
curl -X POST http://localhost:5001/auth/signup `
  -H "Content-Type: application/json" `
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123",
    "confirmPassword": "SecurePass123"
  }'

# Login
curl -X POST http://localhost:5001/auth/login `
  -H "Content-Type: application/json" `
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123"
  }'

# Forgot Password
curl -X POST http://localhost:5001/auth/forgot `
  -H "Content-Type: application/json" `
  -d '{"email": "john@example.com"}'

# Reset Password
curl -X POST http://localhost:5001/auth/reset `
  -H "Content-Type: application/json" `
  -d '{
    "email": "john@example.com",
    "otp": "123456",
    "newPassword": "NewPassword456",
    "confirmPassword": "NewPassword456"
  }'
```

### Using Postman

1. **Create New Request** → Select **POST**
2. **URL**: `http://localhost:5001/auth/signup`
3. **Headers** → Add: `Content-Type: application/json`
4. **Body** → Select `raw` → Paste JSON data
5. **Send**

---

## Debugging

```powershell
# Check if port 5001 is in use
netstat -ano | findstr :5001

# Check if port 3001 is in use
netstat -ano | findstr :3001

# Kill process using port 5001 (get PID from above, replace XXXX)
taskkill /PID XXXX /F

# Check Node processes
Get-Process node

# Clear npm cache
npm cache clean --force

# Reinstall node_modules
Remove-Item node_modules -Recurse -Force
npm install
```

---

## Production Deployment

```powershell
# Backend build (if needed)
npm run build

# Frontend build
cd auth-ui
npm run build

# Outputs:
# Backend: ready for Node.js hosting
# Frontend: dist/ folder ready for static hosting (Netlify, Vercel)
```

---

## Environment Variable Checklist

**Backend (.env)**
```
✓ DB_HOST=localhost
✓ DB_USER=root
✓ DB_PASSWORD=****
✓ DB_NAME=mediguide_auth
✓ EMAIL_USER=your@gmail.com
✓ EMAIL_PASSWORD=****
✓ JWT_SECRET=change-this-in-production
✓ AUTH_PORT=5001
✓ FRONTEND_URL=http://localhost:3001
```

**Frontend (.env)**
```
✓ REACT_APP_API_URL=http://localhost:5001/auth
```

---

## File Structure Verification

```powershell
# Backend
- auth/
  - routes/ (signup.js, login.js, forgot.js, reset.js)
  - db.js
  - email.js
  - server.js
  - package.json
  - .env
  - schema.sql

# Frontend
- auth-ui/
  - Login.jsx
  - Signup.jsx
  - ForgotPassword.jsx
  - ResetPassword.jsx
  - main.jsx
  - index.html
  - index.css
  - package.json
  - .env
  - vite.config.js
  - tailwind.config.js
```

---

## URLs During Development

| Component | URL |
|-----------|-----|
| Login | http://localhost:3001/login |
| Signup | http://localhost:3001/signup |
| Forgot Password | http://localhost:3001/forgot-password |
| Reset Password | http://localhost:3001/reset-password |
| Backend API | http://localhost:5001/auth |
| Backend Health | http://localhost:5001/health |

---

## Useful Links

- **Gmail App Passwords**: https://myaccount.google.com/apppasswords
- **Node Modules Version Check**: `npm outdated`
- **Security Best Practices**: https://owasp.org/
- **React Documentation**: https://react.dev/
- **Express Guide**: https://expressjs.com/guide/routing.html

---

## Backup & Restore

```sql
-- Backup database
mysqldump -u root -p mediguide_auth > backup.sql

-- Restore database
mysql -u root -p mediguide_auth < backup.sql

-- Export users to CSV
SELECT * FROM users INTO OUTFILE '/tmp/users.csv' FIELDS TERMINATED BY ',' LINES TERMINATED BY '\n';
```

---

**Remember**: This is a standalone system - no changes to your main MediGuide project!
