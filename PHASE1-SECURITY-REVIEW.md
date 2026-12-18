# PHASE 1 - SECURITY REVIEW

## 1. Security Assessment Summary

### Overall Risk Level: MEDIUM

The application has several security strengths but also critical vulnerabilities that need remediation before production deployment.

### Verified Security Posture

**Strengths:**
- Password hashing with bcrypt implemented
- CORS configured with IP restrictions (not open to all origins)
- Session timeout mechanisms implemented (45s for learners, 30min for admins)
- File upload validation (image MIME types only, 10MB limit)
- Parameterized SQL queries (prevents SQL injection)
- Input validation on API endpoints
- Passwords not returned in general API responses (sanitized via sanitiseLearner)

**Critical Vulnerabilities:**
- Default/admin credentials not changed
- ADMIN_SESSION_SECRET not configured (falls back to password-derived key)
- JWT_SECRET defaults to weak placeholder
- No HTTPS enforcement (HTTP only in development)
- CORS allows local network IPs but not production domains
- No rate limiting on authentication endpoints
- File uploads stored locally without virus scanning
- Session tokens bound to password-derived key (key changes with password)

## 2. Priority Security Remediation

### HIGH Priority (Must Fix Before Production)

#### 2.1 Change Default Credentials
**Current State:**
- Admin username: "admin"
- Admin password: "admin123" (built-in default)
- Database user: "postgres"
- Database password: "postgres" (in .env)

**Remediation:**
```bash
# Change admin credentials
# 1. Update .env file
ADMIN_USERNAME=your_admin_name
ADMIN_PASSWORD=your_strong_password_here

# 2. Change database password
# Update .env with new password
DB_PASSWORD=your_secure_database_password

# 3. Create dedicated database user (not postgres)
# GRANT permissions to new user only for smartdrive_db
```

#### 2.2 Configure Strong Session Secrets
**Current State:**
- ADMIN_SESSION_SECRET: Empty in .env.example (falls back to password-derived key)
- JWT_SECRET: Default placeholder `'your-secret-key-change-in-production'`

**Remediation:**
```bash
# Generate strong random secrets
# Generate ADMIN_SESSION_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate JWT_SECRET  
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Set in .env
ADMIN_SESSION_SECRET=your_32_character_hex_secret_here
JWT_SECRET=your_32_character_hex_jwt_secret_here
```

#### 2.3 Enable HTTPS Enforcement
**Current State:**
- Application runs HTTP only
- `android:usesCleartextTraffic="true"` in AndroidManifest
- No HSTS headers

**Remediation:**
1. **Configure Traefik with Let's Encrypt**:
   - Set up DNS validation or HTTP-01 challenge
   - Obtain certificates for:
     - `admin.smartdrive.memoryconnect.co.za`
     - `learners.smartdrive.memoryconnect.co.za`
     - `api.smartdrive.memoryconnect.co.za`

2. **Update Android Configuration**:
   ```xml
   <!-- AndroidManifest.xml -->
   android:usesCleartextTraffic="false"
   ```

3. **Add HSTS Headers via Traefik**:
   ```yaml
   # Traefik configuration
   http:
     middlewares:
       headers:
         headers:
           # HSTS header
           browsers: "chrome firefox safari edge"
           stsSeconds: 31536000  # 1 year
           stsIncludeSubdomains: true
           stsPreload: true
           forceSTS: true
           # Redirect HTTP to HTTPS
           sslRedirect: true
         # Content Security Policy
         contentSecurityPolicy: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'self'"
         # Hide powered-by
         removeHeaders: ["X-Powered-By", "X-Content-Type-Options"]
         # Force HTTPS
         sslRedirect: true
   ```

### MEDIUM Priority (Should Fix Before Production)

#### 4.1 Implement Rate Limiting
**Current State:**
- No rate limiting on authentication endpoints
- `/api/learners/authenticate` and `/api/auth/login` are vulnerable to brute force

**Remediation:**
```bash
# Add to server.js Express setup
const rateLimit = require('express-rate-limit');

// Rate limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 requests per window
  message: 'Too many login attempts, please try again after 15 minutes',
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false,
});

// Apply to auth routes
app.use('/api/auth', authLimiter);
app.use('/api/learners/authenticate', authLimiter);
```

#### 4.2 Enhance File Upload Security
**Current State:**
- MIME type validation only (can be spoofed)
- 10MB file size limit
- No virus scanning
- Files stored on server disk

**Remediation:**
```javascript
// Enhanced file upload validation in server.js
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    // Additional validation beyond MIME type
    const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const extension = path.extname(file.originalname).toLowerCase();
    
    if (allowedMimes.includes(file.mimetype) && ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error('Only valid image files are allowed!'));
    }
  }
});
```

#### 4.3 Database Permission Hardening
**Current State:**
- Uses `postgres` superuser in some scripts
- No least-privilege principle applied

**Remediation:**
```sql
-- Create dedicated database user
CREATE USER smartdrive_user WITH PASSWORD 'your_secure_password';

-- Grant only necessary permissions
GRANT CONNECT ON DATABASE smartdrive_db TO smartdrive_user;
GRANT USAGE ON SCHEMA public TO smartdrive_user;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO smartdrive_user;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO smartdrive_user;

-- Revoke from postgres superuser for app connections
-- Use smartdrive_user instead of postgres in .env
```

#### 4.4 Session Security Enhancements
**Current State:**
- Session tokens valid for 12 hours
- Admin sessions timeout after 30 minutes idle
- No session invalidation on password change

**Remediation:**
```javascript
// Enhanced session management in server.js
// Add session rotation on sensitive operations

// 1. Implement session rotation on password change
router.post('/auth/change-password', requireAdmin, async (req, res) => {
  // ... change password logic
  
  // 2. Invalidate all existing sessions for the user
  await db.query(
    'UPDATE active_sessions SET is_online = false WHERE username = $1',
    [req.admin.username]
  );
  
  // 3. Return success with new session
  res.json({ success: true, message: 'Password changed, please sign in again' });
});
```

### LOW Priority (Nice to Have After Production)

#### 5.1 Add Security Headers
**Current State:**
- No security headers beyond basic CORS

**Remediation:**
```javascript
// Add Helmet.js for security headers
const helmet = require('helmet');

app.use(helmet());
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:', 'https:'],
    connectSrc: ["'self'"],
    frameSrc: ["'self'"],
  }
}));
```

#### 5.2 Implement Input Validation
**Current State:**
- Basic validation via express-validator
- Some endpoints validate, others don't

**Remediation:**
```javascript
// Enhanced validation example
const { body, param, query } = require('express-validator');

router.post('/login', [
  body('username')
    .trim()
    .isLength({ min: 3, max: 50 })
    .matches(/^[a-zA-Z0-9]+$/)
    .withMessage('Username must be 3-50 characters without spaces'),
  
  body('password')
    .trim()
    .isLength({ min: 6, max: 128 })
    .withMessage('Password must be 6-128 characters')
], async (req, res) => {
  // Validate results
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  // Proceed with authentication
});
```

#### 5.3 Enable Audit Logging
**Current State:**
- Basic logging via winston
- No audit trail for sensitive operations

**Remediation:**
```javascript
// Add audit logging to server.js
const winston = require('winston');
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/audit.log' })
  ]
});

// Log sensitive operations
app.post('/api/admin/change-settings', requireAdmin, async (req, res) => {
  const { action, changes } = req.body;
  
  logger.info('Admin action', {
    username: req.admin.username,
    action,
    changes,
    timestamp: new Date().toISOString(),
    ip: req.ip
  });
  
  // ... proceed with action
});
```

#### 5.4 Configure IP-based Access Control
**Current State:**
- CORS allows specific local network IP ranges
- No IP whitelisting for API access

**Remediation:**
```javascript
// Add IP whitelisting middleware
const trustedProxies = ['192.168.1.100', '10.0.0.1', '172.16.0.1'];

app.use((req, res, next) => {
  const clientIP = req.ip || req.connection.remoteAddress;
  
  // Allow localhost and trusted proxies
  if (clientIP === '::1' || clientIP === '127.0.0.1' || trustedProxies.includes(clientIP)) {
    return next();
  }
  
  // Check X-Forwarded-For if behind proxy
  const forwardedFor = req.headers['x-forwarded-for'];
  if (forwardedFor) {
    const ip = forwardedFor.split(',')[0].trim();
    if (trustedProxies.includes(ip)) {
      return next();
    }
  }
  
  // Reject unknown IPs
  return res.status(403).json({
    success: false,
    message: 'Access denied. This API is not available from your network.'
  });
});
```

## 3. Security Configuration Checklist

### Pre-Deployment Security Checklist
- [ ] Change all default passwords and credentials
- [ ] Configure ADMIN_SESSION_SECRET with strong random value
- [ ] Configure JWT_SECRET with strong random value
- [ ] Enable HTTPS via Traefik/Let's Encrypt
- [ ] Restrict CORS to production domains only
- [ ] Implement rate limiting on auth endpoints
- [ ] Harden database user permissions (least privilege)
- [ ] Configure security headers (Helmet.js + HSTS)
- [ ] Set up file upload validation beyond MIME types
- [ ] Configure IP-based access control where appropriate
- [ ] Enable audit logging for sensitive operations
- [ ] Test all security configurations in staging
- [ ] Document security configuration in runbook

### Post-Deployment Security Checklist
- [ ] Verify HTTPS is working end-to-end
- [ ] Test rate limiting functionality
- [ ] Verify file upload validation works
- [ ] Test session management (timeout, invalidation)
- [ ] Verify database user has correct permissions
- [ ] Check logs for security events
- [ ] Monitor for brute force attempts
- [ ] Verify backup encryption
- [ ] Review access logs weekly
- [ ] Update secrets quarterly

## 4. Security Incident Response

### 3.1 Security Incident Categories
1. **Credential Exposure**: Default passwords discovered, leaked secrets
2. **Unauthorized Access**: Failed login attempts, session hijacking
3. **Data Breach**: Unauthorized data access or export
4. **Service Disruption**: DoS, resource exhaustion
5. **Configuration Drift**: Deviations from secure baseline

### 3.2 Incident Response Procedures
1. **Identify**: Determine scope and impact
2. **Contain**: 
   - Revoke compromised tokens/sessions
   - Change affected credentials
   - Isolate affected systems
3. **Eradicate**: 
   - Remove vulnerability root cause
   - Patch and update configurations
4. **Recover**: 
   - Restore from clean backup
   - Validate data integrity
   - Gradual re-enablement of services
5. **Learn**: 
   - Document incident root cause
   - Update security controls
   - Review and improve incident response plan

### 3.3 Contact Information
- **Security Team**: [To be defined]
- **Emergency Contact**: [To be defined]
- **Incident Report**: [To be defined]

## 5. Summary

### Verified Security Issues
- ⚠️ Default admin credentials ("admin"/"admin123")
- ⚠️ ADMIN_SESSION_SECRET not configured (password-derived fallback)
- ⚠️ JWT_SECRET uses weak placeholder
- ⚠️ No HTTPS enforcement
- ⚠️ No rate limiting on auth endpoints
- ⚠️ CORS restricted to local IPs (acceptable for LAN but needs production domain restriction)
- ⚠️ File uploads lack virus scanning
- ⚠️ Database uses superuser in some scripts

### Recommended Security Actions (Priority Order)
1. **Immediate**: Change all default credentials
2. **Immediate**: Configure strong ADMIN_SESSION_SECRET and JWT_SECRET
3. **High**: Enable HTTPS via Traefik/Let's Encrypt
4. **High**: Implement rate limiting on auth endpoints
5. **Medium**: Harden database user permissions
6. **Medium**: Add security headers and HSTS
7. **Low**: Enhance file upload validation
8. **Low**: Enable audit logging

### Security Rating: 
**Production-Ready After**: All HIGH priority items addressed
**Full Hardening After**: All MEDIUM and LOW items addressed

The application requires security remediation before production deployment, particularly credential management, HTTPS enforcement, and rate limiting. The remediation can be completed within 2-3 hours of focused work.