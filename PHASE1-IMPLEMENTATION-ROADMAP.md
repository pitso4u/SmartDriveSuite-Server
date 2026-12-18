# PHASE 1 - IMPLEMENTATION ROADMAP

## 6. Implementation Order (5-Milestone Approach)

### Milestone 1: Infrastructure and Docker Setup (Day 1)
**Duration**: 2-3 hours  
**Goal**: Set up infrastructure, containers, and basic configuration

#### Tasks:
1. **Verify GCP VM resources**:
   - Confirm RAM (4GB), CPU (2 vCPUs), disk (100GB SSD)
   - Check current memory consumption (~2.5GB)
   
2. **Configure DNS**:
   - Create records for:
     - admin.smartdrive.memoryconnect.co.za
     - learners.smartdrive.memoryconnect.co.za
     - api.smartdrive.memoryconnect.co.za
   - Point to sss-prod-01 IP address

3. **Set up Traefik**:
   ```bash
   docker compose up -d traefik
   ```
   - Configure HTTPS with Let's Encrypt
   - Set entrypoints for web/secure
   - Add middleware for authentication, rate limiting, logging

4. **Start PostgreSQL container**:
   ```bash
   docker compose up -d postgres
   ```
   - Verify database is running
   - Run initial migrations

5. **Create .env file** from template with production values

6. **Test LAN discovery**:
   - Verify UDP port 45000 is accessible
   - Test client device connection

7. **Verify application startup**:
   - `npm start` in server directory
   - `cd admin-app && npm run dev`
   - `cd client-test-app && npm run dev`

### Milestone 2: Database Deployment and Backup (Day 2)
**Duration**: 1-2 hours  
**Goal**: Deploy PostgreSQL, run migrations, configure backups

#### Tasks:
1. **Start PostgreSQL**:
   ```bash
   docker compose up -d postgres
   ```

2. **Verify database connectivity**:
   ```sql
   CREATE DATABASE smartdrivesuite;
   GRANT ALL PRIVILEGES ON DATABASE smartdrivesuite TO smartdrive_user;
   ```

3. **Run migrations**:
   ```bash
   # Build transpiled output first
   cd Server && npm run build
   
   # Or run migration scripts manually
   node migrations/create_*.js
   ```

4. **Verify schema**:
   ```sql
   SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
   ```

5. **Configure backup**:
   - Daily: `pg_dump ... | gzip > /backups/daily.sql.gz`
   - Weekly: Full dump to cloud storage
   - Monthly: Offsite backup

6. **Test data integrity**:
   - Insert sample data
   - Verify all tables populated correctly

### Milestone 3: Security Hardening and Rate Limiting (Day 3)
**Duration**: 2-3 hours  
**Goal**: Secure the application, implement rate limiting, harden credentials

#### Tasks:
1. **Change default credentials**:
   - Update `.env`: ADMIN_USERNAME, ADMIN_PASSWORD, DB_PASSWORD
   - Remove "postgres"/"123456" superuser access

2. **Generate strong secrets**:
   ```bash
   JWT_SECRET=$(openssl rand -hex 32)
   ADMIN_SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
   ```

3. **Enable HTTPS via Traefik**:
   - Configure Let's Encrypt certificates
   - Set `sslRedirect: true`, `forceSTS: true`

4. **Implement rate limiting**:
   ```javascript
   const rateLimit = require('express-rate-limit');
   
   const authLimiter = rateLimit({
     windowMs: 15 * 60 * 1000,
     max: 10,
     message: 'Too many login attempts',
   });
   
   app.use('/api/auth', authLimiter);
   app.use('/api/learners/authenticate', authLimiter);
   ```

5. **Add security headers** (Helmet.js):
   ```javascript
   const helmet = require('helmet');
   app.use(helmet());
   ```

6. **Test rate limiting**:
   - Attempt multiple login attempts
   - Verify 429 responses after threshold

### Milestone 4: Testing and Validation (Day 4)
**Duration**: 2-4 hours  
**Goal**: Comprehensive testing of all endpoints and functionality

#### Tasks:
1. **Functional Testing**:
   - Login as learner
   - Login as admin
   - File upload test (image only, under 10MB)
   - Session management (login/logout, timeout)
   - Learner CRUD operations
   - Vehicle creation and odometer logging
   - Payment processing
   - Progress tracking submission

2. **API Endpoint Testing**:
   - `/api/health` - health check
   - `/api/test` - server reachable
   - `/api/users` - user count
   - `/api/learners` - list learners
   - `/api/learners/{id}` - get learner
   - `/api/sessions/active` - active sessions
   - `/api/payments` - payments list
   - `/api/vehicle` - vehicles list
   - `/api/vehicles/{id}` - vehicle details
   - `/api/vehicles/odometer` - log odometer
   - `/api/sync/push` - sync push
   - `/api/sync/pull` - sync pull

3. **Examine Results**:
   - Validate response formats
   - Check error handling
   - Verify sensitive field sanitization
   - Test pagination and filtering

### Milestone 5: Monitoring and Documentation (Day 5)
**Duration**: 1-2 hours  
**Goal**: Production monitoring, alerting, and documentation

#### Tasks:
1. **Monitoring Setup**:
   - Install Prometheus Node Exporter
   - Configure Grafana dashboards
   - Set up alerts for:
     - Memory usage > 80%
     - Disk usage > 85%
     - CPU usage > 85%
     - Health check failures
     - Database connection errors

2. **Logging Configuration**:
   - Structured JSON logging
   - File rotation for logs
   - Centralized log aggregation (ELK or similar)

3. **Documentation**:
   - Create deployment guide
   - Document security hardening steps
   - Document rollback procedures
   - Document backup/restore procedures
   - Document incident response plan

4. **Final Verification**:
   - All endpoints functional
   - Health checks passing
   - Backup verified
   - Firewall rules confirmed
   - CORS working correctly

## 7. Detailed Task Breakdown by Component

### 7.1 Backend Services
| Service | Command | Status |
|---------|---------|--------|
| Server | `npm start` | Pending |
| Admin App | `cd admin-app && npm run dev` | Pending |
| Client Test App | `cd client-test-app && npm run dev` | Pending |

### 7.2 Database
| Step | Command | Status |
|------|---------|--------|
| Start PostgreSQL | `docker compose up -d postgres` | Pending |
| Run Migrations | `node migrations/*.js` | Pending |
| Verify Schema | `psql -U smartdrive_user -d smartdrive_db -c "\dt"` | Pending |
| Create User | `CREATE USER smartdrive_user WITH PASSWORD '...'` | Pending |
| Grant Permissions | `GRANT ... TO smartdrive_user` | Pending |

### 7.3 Authentication
| Feature | Implementation | Status |
|---------|---------------|--------|
| Learner Login | `POST /api/learners/authenticate` | Pending |
| Admin Login | `POST /api/auth/login` | Pending |
| Token Verification | JWT middleware (`verifyToken`) | Implemented |
| Session Tracking | Active sessions in `active_sessions` | Implemented |
| Password Change | Session invalidation on change | Pending |

### 7.4 File Uploads
| Feature | Implementation | Status |
|---------|---------------|--------|
| Storage | `uploads/` directory | Pending |
| MIME Validation | Image-only filter | Pending |
| Size Limit | 10MB limit | Pending |
| Virus Scanning | Not implemented | Pending |

### 7.5 LAN Discovery
| Feature | Implementation | Status |
|---------|---------------|--------|
| UDP Broadcast | Port 45000 | Implemented |
| Device Registration | `/api/devices/register` | Pending |
| Auto-correct device type | From deviceId | Implemented |

### 7.6 Environment Variables
| Variable | Value | Status |
|----------|-------|--------|
| DB_HOST | localhost/postgres | Configurable |
| DB_PORT | 5432 | Configurable |
| DB_NAME | smartdrive_db | Configurable |
| DB_USER | postgres | Configurable |
| DB_PASSWORD | your_password_here | ⚠️ CHANGE REQUIRED |
| PORT | 3003 | Configurable |
| NODE_ENV | development → production | Configurable |
| ADMIN_USERNAME | admin | ⚠️ CHANGE REQUIRED |
| ADMIN_PASSWORD | admin123 | ⚠️ CHANGE REQUIRED |
| ADMIN_SESSION_SECRET | (empty) | ⚠️ GENERATE REQUIRED |
| JWT_SECRET | placeholder | ⚠️ GENERATE REQUIRED |
| BROADCAST_PORT | 45000 | Configurable |
| SERVER_NUMBER | 1 | Configurable |

## 8. Risk Mitigation During Implementation

### 8.1 Pre-Deployment Checks
- [ ] Verify GCP VM has sufficient resources
- [ ] Confirm network allows local traffic (port 3003, 45000)
- [ ] Ensure firewall rules allow required ports
- [ ] Test DNS resolution for domain names
- [ ] Verify PostgreSQL is accessible before starting SmartDrive

### 8.2 During Deployment
- Monitor memory usage during startup
- Watch for database connection pool exhaustion
- Verify UDP broadcast works from client devices
- Check for SSL certificate issues

### 8.3 Post-Deployment
- Review application logs for errors
- Verify all API endpoints return correct status codes
- Test failover scenarios (server restart, database restart)
- Validate backup restoration procedure

## 9. Implementation Roadmap Timeline

```
Week 1 (Days 1-3): 
  ├── Day 1: Infrastructure setup, Docker Compose, Traefik config
  └── Day 2: Database setup, migrations, backup configuration
  
Week 2 (Days 4-5):
  ├── Day 4: Security hardening, rate limiting, testing
  └── Day 5: Monitoring, documentation, final verification
```

## 10. Success Criteria

### 10.1 Functional Requirements
- [ ] Learners can register and take tests
- [ ] Learners can view results and retake tests
- [ ] Admins can manage users and sessions
- [ ] Vehicles can be created and logged
- [ ] Payments can be processed
- [ ] File uploads work (images only, under 10MB)

### 10.2 Non-Functional Requirements
- [ ] Application responds within 2 seconds for API calls
- [ ] 99% uptime availability
- [ ] Data encrypted at rest (TLS in transit, AES at rest if applicable)
- [ ] Logs are structured and searchable
- [ ] Backups restore successfully
- [ ] Rollback procedure documented and tested

### 10.3 Operational Requirements
- [ ] Health checks pass regularly
- [ ] Alerts configured for resource thresholds
- [ ] Monitoring dashboard operational
- [ ] Incident response plan documented
- [ ] Runbooks updated

## 11. Dependencies Between Milestones

| Milestone | Depends On |
|-----------|------------|
| 1 (Infrastructure) | None |
| 2 (Database) | Milestone 1 |
| 3 (Security) | Milestone 2 |
| 4 (Testing) | Milestones 1-3 |
| 5 (Monitoring) | Milestone 4 |

## 12. Summary

The implementation roadmap follows a structured 5-milestone approach over 5 days:

1. **Milestone 1** (Docker + Traefik + PostgreSQL): Foundation setup
2. **Milestone 2** (Migrations + Backups): Database deployment
3. **Milestone 3** (Security + Rate Limiting): Hardening
4. **Milestone 4** (Testing): Comprehensive validation
5. **Milestone 5** (Monitoring + Docs): Production readiness

Total estimated effort: 10-17 hours across 5 milestones.

The roadmap prioritizes critical path items first (database, security, testing) while allowing parallel preparation of non-critical items (monitoring, documentation).
