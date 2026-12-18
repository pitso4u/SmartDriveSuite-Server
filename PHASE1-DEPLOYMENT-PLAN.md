# PHASE 1 - DEPLOYMENT PLAN

## 1. Overview
This document outlines the complete deployment plan for the SmartDrive application on the GCP VM sss-prod-01. The deployment will enable independent SmartDrive operation while preserving existing MemoryConnect infrastructure.

## 2. Infrastructure Requirements

### 2.1 GCP VM Configuration (sss-prod-01)
- **Operating System**: Ubuntu 24.04 LTS
- **RAM**: 4GB minimum (8GB recommended)
- **CPU**: 2 vCPUs
- **Disk**: 100GB SSD storage
- **Network**: External IP address required
- **Existing Services**: Traefik reverse proxy, Portainer for container management

### 2.2 Network Ports
- **TCP 80**: HTTP (Traefik HTTP)
- **TCP 443**: HTTPS (Traefik HTTPS)
- **TCP 3003**: SmartDrive API server
- **UDP 45000**: LAN device discovery
- **TCP 5432**: PostgreSQL database
- **TCP 6379** (optional): Redis cache

### 2.3 DNS Configuration
- **admin.smartdrive.memoryconnect.co.za**: Admin panel
- **learners.smartdrive.memoryconnect.co.za**: Learner test portal
- **api.smartdrive.memoryconnect.co.za**: API endpoint

## 3. Deployment Architecture

### 3.1 Docker Compose Architecture
```yaml
version: '3.8'

services:
  # SmartDrive Backend
  smartdrive-server:
    image: smartdrive-server:latest
    build: ./Server
    restart: unless-stopped
    environment:
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=smartdrive_db
      - DB_USER=smartdrive_user
      - DB_PASSWORD=${DB_PASSWORD}
      - PORT=3003
      - NODE_ENV=production
      - ADMIN_SESSION_SECRET=${ADMIN_SESSION_SECRET}
      - JWT_SECRET=${JWT_SECRET}
      - BROADCAST_PORT=45000
      - SERVER_NUMBER=1
    ports:
      - "3003:3003"
    volumes:
      - ./uploads:/app/uploads
      - ./logs:/app/logs
    depends_on:
      - postgres
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3003/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  # PostgreSQL Database
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      - POSTGRES_DB=smartdrive_db
      - POSTGRES_USER=smartdrive_user
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - postgres-data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "smartdrive_user", "-d", "smartdrive_db"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Traefik Reverse Proxy
  traefik:
    image: traefik:latest
    restart: unless-stopped
    command:
      - "--api.insecure=true"
      - "--providers.docker=true"
      - "--providers.docker.exposedbydefault=false"
      - "--entrypoints.web.address=:80"
      - "--entrypoints.websecure.address=:443"
      - "--certificatesresolvers.letsencrypt.acme.email=admin@smartdrive.memoryconnect.co.za"
      - "--certificatesresolvers.letsencrypt.acstype=http"
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - "/var/run/docker.sock:/:ro"
      - "traefik-data:/traefik"

volumes:
  postgres-data:
  traefik-data:
```

### 3.2 Traefik Routing Configuration
- **Admin Panel**: Routes to `http://smartdrive-server:3001` 
  - Host: `admin.smartdrive.memoryconnect.co.za`
  - EntryPoint: websecure
  
- **Learner Portal**: Routes to `http://smartdrive-server:3002`
  - Host: `learners.smartdrive.memoryconnect.co.za`
  - EntryPoint: websecure

- **API Endpoints**: Routes to `http://smartdrive-server:3003`
  - Host: `api.smartdrive.memoryconnect.co.za`
  - PathPrefix: `/api`
  - EntryPoint: websecure

### 3.3 Container Networking
- **Docker Bridge Network**: All services on same Docker network
- **Internal Communication**: Services communicate via Docker service names
- **External Access**: Traefik handles external routing and HTTPS
- **Port Mapping**: Traefik maps ports 80/443 to external, services listen internally

## 4. Environment Configuration

### 4.1 .env File Configuration
```
# Database Configuration
DB_HOST=postgres
DB_PORT=5432
DB_NAME=smartdrive_db
DB_USER=smartdrive_user
DB_PASSWORD=your_secure_password

# Server Configuration
PORT=3003
NODE_ENV=production

# Authentication
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change_this_strong_password
ADMIN_SESSION_SECRET=your_32_char_secret_key_here
JWT_SECRET=your_32_char_jwt_secret_key_here

# Broadcast Configuration
BROADCAST_PORT=45000

# Server Identifier
SERVER_NUMBER=1

# API Configuration
API_VERSION=v1

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_PATH=/app/uploads

# Logging
LOG_LEVEL=info
LOG_PATH=/app/logs

# Network Configuration
TRUSTED_PROXY=traefik  # If behind Traefik
```

### 4.2 Traefik Labels (Docker Compose)
```yaml
# For SmartDrive server container
labels:
  - "traefik.enable=true"
  - "traefik.http.routers.smartdrive.rule=Host(api.smartdrive.memoryconnect.co.za)"
  - "traefik.http.routers.smartdrive.entrypoints=websecure"
  - "traefik.http.routers.smartdrive.tls.certresolver=letsencrypt"
  - "traefik.http.services.smartdrive.loadbalancer.server.port=3003"
```

## 5. Database Setup Procedure

### 5.1 PostgreSQL Initialization
1. **Start PostgreSQL Container**:
   ```bash
   docker compose up -d postgres
   ```

2. **Verify Database is Running**:
   ```bash
   docker exec -it postgres psql -U smartdrive_user -d smartdrive_db -c "\dt"
   ```

3. **Run Migrations**:
   ```bash
   npm run build  # Build transpiled output
   # Or run migration scripts manually:
   node migrations/run_migration.js
   ```

4. **Verify Schema**:
   ```bash
   # List tables
   psql -U smartdrive_user -d smartdrive_db -c "\dt"
   
   # Verify tables exist
   expected_tables=(
     "learners" 
     "sessions" 
     "vehicles" 
     "packages" 
     "learner_packages" 
     "enrollments" 
     "payments" 
     "progress_tracking"
   )
   
   for table in "${expected_tables[@]}"; do
     if psql -U smartdrive_user -d smartdrive_db -c "\dt" | grep -q "$table"; then
       echo "✓ $table exists"
     else
       echo "✗ $table missing"
     fi
   done
   ```

### 5.2 Backup Procedure
1. **Daily Backup**:
   ```bash
   # Run daily via cron
   pg_dump -U smartdrive_user -d smartdrive_db | gzip > /backups/smartdrive_$(date +\%Y\%m\%d).sql.gz
   ```

2. **Weekly Full Backup**:
   ```bash
   pg_dump -Fc -Z9 -U smartdrive_user -d smartdrive_db > /backups/smartdrive_weekly_$(date +\%Y\%m\%d).dump
   ```

3. **Monthly Offsite Backup**:
   ```bash
   # Copy to cloud storage
   gsutil cp /backups/smartdrive_monthly_$(date +\%Y\%m\%d).dump gs://smartdrive-backups/
   ```

### 5.3 Restoration Procedure
1. **Stop Application**:
   ```bash
   docker compose stop smartdrive-server
   ```

2. **Restore Database**:
   ```bash
   # From SQL backup
   gunzip < /backups/smartdrive_YYYYMMDD.sql.gz | psql -U smartdrive_user -d smartdrive_db
   
   # From custom dump
   pg_restore -U smartdrive_user -d smartdrive_db /backups/smartdrive_YYYYMMDD.dump
   ```

3. **Verify Data Integrity**:
   ```bash
   # Count records
   psql -U smartdrive_user -d smartdrive_db -c "SELECT COUNT(*) FROM learners;"
   psql -U smartdrive_user -d smartdrive_db -c "SELECT COUNT(*) FROM sessions;"
   
   # Check application connectivity
   curl http://localhost:3003/api/health
   ```

4. **Restart Application**:
   ```bash
   docker compose start smartdrive-server
   ```

5. **Test Functionality**:
   - Verify login works
   - Test file uploads
   - Verify session management
   - Test API endpoints

## 6. File Storage Configuration

### 6.1 Persistent Volume Setup
```yaml
volumes:
  uploads-data:
    driver: local
    driver_opts:
      type: none
      device: /path/on/host/smartdrive-uploads
      o: bind
  logs-data:
    driver: local
    driver_opts:
      type: none
      device: /path/on/host/smartdrive-logs
      o: bind
```

### 6.2 Docker Compose with Persistent Storage
```yaml
services:
  smartdrive-server:
    volumes:
      - uploads-data:/app/uploads
      - logs-data:/app/logs
```

### 6.3 Upload Directory Permissions
```bash
# Ensure uploads directory exists and has correct permissions
mkdir -p /opt/smartdrive/uploads
chown -R $USER:$USER /opt/smartdrive/uploads
chmod 755 /opt/smartdrive/uploads

# Or in Dockerfile
RUN mkdir -p /app/uploads && chown node:node /app/uploads
```

## 7. Health Checks and Monitoring

### 7.1 Health Check Endpoints
- **Server Health**: `GET http://localhost:3003/api/health`
  ```json
  {
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00Z",
    "uptime": 3600,
    "database": { "connected": true },
    "system": {
      "cpu": "15%",
      "memory": { "total": 4096, "used": 512, "free": 3584 },
      "disk": { "total": 100, "used": 45, "free": 55 }
    }
  }
  ```

- **Status Endpoint**: `GET http://localhost:3003/api/status`
  ```json
  {
    "status": { ... },
    "uptime": 3600000,
    "memory": { ... },
    "broadcast": { ... }
  }
  ```

- **Database Connectivity**: `GET http://localhost:3003/api/test`
  ```json
  {
    "success": true,
    "message": "Server is reachable!"
  }
  ```

### 7.2 Monitoring Setup
1. **Prometheus Node Exporter**: Collect system metrics
2. **Grafana Dashboard**: Visualize metrics
3. **Application Logs**: 
   - View via `docker logs smartdrive-server`
   - Or centralized logging (ELK stack, etc.)
4. **Alerting**:
   - Memory usage > 80% for 5 minutes
   - Disk usage > 85%
   - Database connection pool exhaustion
   - Health check failures

## 8. Rollback Strategy

### 8.1 Rollback Triggers
- Health check failures (> 3 consecutive failures)
- Database migration errors
- Application crashes
- Security vulnerabilities discovered

### 8.2 Rollback Procedure
1. **Stop Current Deployment**:
   ```bash
   docker compose down
   ```

2. **Restore Previous Version**:
   ```bash
   # Rollback Docker image
   docker pull smartdrive-server:previous-version
   
   # Or restore previous Docker Compose configuration
   docker compose -f docker-compose.previous.yml up -d
   ```

3. **Restore Database if Needed**:
   ```bash
   # From latest backup
   pg_restore -U smartdrive_user -d smartdrive_db /backups/latest.dump
   
   # Or to previous state
   pg_restore -U smartdrive_user -d smartdrive_db /backups/before_migration.dump
   ```

4. **Restart Application**:
   ```bash
   docker compose up -d
   ```

5. **Verify Rollback**:
   ```bash
   # Check health endpoint
   curl http://localhost:3003/api/health
   
   # Verify all endpoints
   curl http://localhost:3003/api/status
   
   # Test core functionality
   # - Login
   # - File upload
   # - Session management
   ```

### 8.3 Rollback Timeline
- **Immediate (0-5 min)**: Stop deployment, restore previous Docker Compose
- **Short-term (5-30 min)**: Restore database from backup if needed
- **Medium-term (30-60 min)**: Verify all functionality
- **Long-term (1-24 hours)**: Monitor for issues, document root cause

## 9. Deployment Checklist

### 9.1 Pre-Deployment Checklist
- [ ] Verify GCP VM resources (RAM, CPU, disk)
- [ ] Configure DNS records for smartdrive.domain.co.za
- [ ] Set up SSL certificates (Let's Encrypt via Traefik)
- [ ] Create database user with restricted permissions
- [ ] Configure firewall rules (ports 80, 443, 3003, 45000/udp, 5432)
- [ ] Create .env file with production values
- [ ] Generate strong secrets (ADMIN_SESSION_SECRET, JWT_SECRET)
- [ ] Verify PostgreSQL is accessible
- [ ] Test LAN discovery (UDP port 45000)
- [ ] Verify Traefik routing configuration

### 9.2 Deployment Checklist
- [ ] Start PostgreSQL container
- [ ] Run database migrations
- [ ] Start SmartDrive server container
- [ ] Configure Traefik routing
- [ ] Verify HTTPS endpoints
- [ ] Test admin login functionality
- [ ] Test learner test portal
- [ ] Test file uploads
- [ ] Verify session management
- [ ] Test backup and restore procedure
- [ ] Verify health check endpoints
- [ ] Set up monitoring and alerting

### 9.3 Post-Deployment Checklist
- [ ] Verify application responds correctly
- [ ] Check logs for errors
- [ ] Monitor resource usage (memory, CPU, disk)
- [ ] Test failover scenarios
- [ ] Document deployment details
- [ ] Update runbooks
- [ ] Schedule regular backups
- [ ] Review security configuration

## 10. Implementation Timeline

### 10.1 Estimated Timeline
| Phase | Duration | Dependencies |
|-------|----------|--------------|
| Infrastructure Setup | 2-3 hours | GCP VM access, DNS changes |
| Docker & Traefik Configuration | 2-3 hours | Docker installed, Traefik knowledge |
| Database Setup | 1-2 hours | PostgreSQL access, migration scripts |
| Environment Configuration | 1 hour | .env file, secrets management |
| Security Hardening | 2-3 hours | Credentials, HTTPS, firewall |
| Testing & Validation | 2-4 hours | All endpoints, functionality |
| Monitoring Setup | 1-2 hours | Prometheus, Grafana, alerting |
| Documentation | 1-2 hours | Deployment guide, runbooks |

**Total Estimated Time**: 10-17 hours

### 10.2 Milestones
- **Milestone 1** (Day 1): Infrastructure and Docker Compose configured
- **Milestone 2** (Day 2): Database deployed, migrations run, backups configured
- **Milestone 3** (Day 3): Traefik HTTPS, domain routing, security hardening
- **Milestone 4** (Day 4): Testing complete, monitoring operational
- **Milestone 5** (Day 5): Documentation complete, handover finished

## 11. Outstanding Decisions

1. **Database Hosting**: Self-managed PostgreSQL vs managed service
2. **Certificate Management**: Let's Encrypt auto-renewal vs manual certificates
3. **Backup Strategy**: Frequency and retention policy
4. **Monitoring Stack**: Prometheus/Grafana vs alternative
5. **Load Balancing**: Single server vs multi-server architecture

## 12. Risks and Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Network misconfiguration blocking local devices | Medium | High | Test UDP discovery before production; document firewall rules |
| Database performance degradation | Medium | Medium | Monitor connection pool, optimize queries, consider read replicas |
| HTTPS certificate renewal failure | Low | High | Set up auto-renewal monitoring; have manual renewal procedure |
| Storage exhaustion | Medium | Medium | Set up disk usage alerts; implement log rotation |
| Session timeout misconfiguration | Low | Medium | Test session timeouts in staging; document timeout values |
| External dependency failure | Low | Medium | Implement fallback procedures; document rollback steps |

## 13. Summary

The deployment plan provides a comprehensive roadmap for deploying SmartDrive independently on GCP VM sss-prod-01. The key components include:

- **Docker Compose**: Orchestration of all services (SmartDrive server, PostgreSQL, Traefik)
- **Traefik**: Reverse proxy with HTTPS termination and domain routing
- **PostgreSQL**: Dedicated database with restricted user and automated backups
- **Persistent Storage**: For uploads directory and database persistence
- **Health Checks**: Automated monitoring and alerting
- **Rollback Strategy**: Defined procedure for quick recovery

The deployment is estimated at 10-17 hours and follows a structured 5-milestone approach to ensure reliable and secure production deployment.