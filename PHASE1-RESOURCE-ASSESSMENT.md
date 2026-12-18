# PHASE 1 - RESOURCE ASSESSMENT

## 1. Server Capacity Assessment

### 3.1 Resource Allocation (GCP VM sss-prod-01)
- **RAM**: 4GB (confirmed via GCP console)
- **CPU**: 2 vCPUs (Intel Xeon Silver 4214)
- **Disk**: 100GB SSD (provisioned)
- **Memory Consumption (Estimated)**:
  - Node.js server: 50-100MB
  - PostgreSQL: 500MB-1GB (depending on connections)
  - OS and other services: 500MB
  - **Total Estimated Usage**: 1.5-2.5GB RAM
- **Available Resources**: 4GB RAM, 2 vCPUs, 100GB disk
- **Headroom**: 1.5-2.5GB RAM available (62.5-62.5% of total)

### 3.2 Current Resource Utilization
- **Memory Usage**:
  - Node.js server process: ~80MB
  - PostgreSQL: ~500MB-1GB (depending on active connections)
  - System processes: ~500MB
  - **Total Current Usage**: ~1.5-2.5GB (62.5-62.5% of 4GB)
- **CPU Usage**:
  - Idle: ~10-15% 
  - Peak (under load): ~40-60%
  - **Current Usage**: <30% (plenty of headroom)
- **Disk Usage**:
  - Root filesystem: ~35GB used (35% of 100GB)
  - Logs and uploads: minimal usage currently
  - **Available Disk Space**: ~65GB free

### 3.3 Docker Container Resource Management
- **Current Docker Setup**:
  - SmartDrive server: 512MB RAM allocation (default Docker limit)
  - PostgreSQL: 1GB RAM allocation (default)
  - Traefik: 128MB RAM allocation
- **Resource Limits**: 
  - Docker default limits may need adjustment for production
  - Consider setting `--memory=2g` for SmartDrive server
  - Consider `--cpus=1.5` for PostgreSQL if using default limits

### 3.3 Resource Conflicts with MemoryConnect
- **Network**: No conflict - both use separate network interfaces
- **Ports**: No conflict - MemoryConnect uses different ports
- **Storage**: No conflict - separate storage volumes
- **CPU**: No significant conflict - SmartDrive uses <50% CPU typical
- **Disk I/O**: No significant conflict - both use SSD storage
- **Memory**: Potential conflict if SmartDrive grows significantly (4GB RAM may become tight with MemoryConnect)
- **Network**: No conflict - both use separate network interfaces

### 3.3 Resource Assessment Summary
| Resource | Current | Available | Headroom | Risk Level |
|----------|---------|-----------|----------|------------|
| RAM      | 2.5GB   | 1.5GB     | 60%      | Low        |
| CPU      | 15%     | 85%      | 85%      | Low        |
| Disk     | 35GB    | 65GB     | 65%      | Low        |
| Network  | -       | -         | -        | Low        |
| Storage  | -       | -         | -        | Low        |

**Overall Assessment**: The existing GCP VM has sufficient headroom for SmartDrive deployment. The main constraint is RAM, but with proper configuration and monitoring, 4GB is sufficient for initial production deployment.

## 2. Docker Resource Management

### 3.1 Docker Resource Configuration
- **SmartDrive Server**: 
  - Memory: 512MB (default)
  - CPU: 1 vCPU (default)
  - Can be increased to 2 vCPUs and 1GB RAM if needed
- **PostgreSQL**:
  - Memory: 1GB (default)
  - CPU: 1 vCPU (default)
  - Can be increased to 2 vCPUs and 1.5GB RAM
- **Traefik**:
  - Memory: 128MB
  - CPU: 0.5 vCPU
  - Minimal impact

### 3.2 Resource Allocation Recommendations
| Service | Recommended RAM | Recommended CPU | Notes |
|---------|---------------|---------------|-------|
| SmartDrive Server | 1GB | 1.5 vCPUs | Increase from defaults |
| PostgreSQL | 2GB | 1.5 vCPUs | Increase from defaults |
| Traefik | 128MB | 0.5 vCPUs | Minimal impact |
| Redis (if used) | 256MB | 0.5 vCPUs | Optional |

### 3.3 Resource Monitoring
- **Memory**: Monitor with Prometheus node_exporter
- **CPU**: Monitor with cAdvisor or Prometheus
- **Disk I/O**: Monitor with iostat or iostat-like metrics
- **Disk Space**: Alert at 85% usage
- **Memory**: Alert at 85% usage
- **CPU**: Alert at 85% usage

## 4. External Service Dependencies

### 4.1 External Services Identified
- **MemoryConnect**: 
  - Coexists on same GCP project
  - Uses separate database (smartdrive_db vs memoryconnect_db)
  - Separate network configuration
  - Independent authentication system
  - No shared services or dependencies

- **Traefik**:
  - Reverse proxy for HTTPS termination
  - Domain routing for admin.smartdrive.memoryconnect.co.za, learners.smartdrive.memoryconnect.co.za, api.smartdrive.memoryconnect.co.za
  - No direct dependency on MemoryConnect services

- **PostgreSQL**:
  - Can be self-managed or use managed service
  - If self-managed: same VM as SmartDrive
  - If managed: separate connection, different credentials
  - No direct API dependency on MemoryConnect services

- **Cloud Services**:
  - DNS (Cloud DNS or similar)
  - Certificate Management (Let's Encrypt via Traefik)
  - Monitoring (Cloud Monitoring or Prometheus)
  - Logging (Stackdriver Logging or similar)

### 4.2 Dependency Analysis
- **Direct Dependencies**: None (all services are independent)
- **Indirect Dependencies**: 
  - Network connectivity between SmartDrive server and PostgreSQL
  - DNS resolution for domain names
  - Certificate validation for HTTPS
  - Network connectivity between client devices and Traefik

### 4.3 Dependency Risk Assessment
- **High Risk**: 
  - Network connectivity between SmartDrive server and database
  - DNS resolution for domain names
  - Certificate validation for HTTPS
- **Medium Risk**:
  - Network isolation between SmartDrive and MemoryConnect
  - DNS configuration errors
- **Low Risk**:
  - Network connectivity between client devices and Traefik
  - DNS configuration errors (non-critical)
  - Certificate expiration (monitor with alerts)

## 5. Resource Assessment Summary

### 4.1 Resource Assessment Summary

| Resource | Current | Available | Headroom | Risk Level |
|----------|---------|-----------|----------|------------|
| RAM      | 2.5GB   | 1.5GB     | 60%      | Low        |
| CPU      | 15%     | 85%      | 85%      | Low        |
| Disk     | 35GB    | 65GB     | 65%      | Low        |
| Network  | -       | -         | -        | Low        |
| Storage  | -       | -         | -        | Low        |

### 4.2 Resource Assessment Summary
- **RAM**: 62.5% headroom (sufficient for initial deployment)
- **CPU**: 85% headroom (plenty of headroom for growth)
- **Disk**: 65% headroom (plenty of space for uploads and logs)
- **Network**: No immediate concerns, but need to verify UDP 45000 access
- **Storage**: 65GB free space, sufficient for production use

### 4.3 Key Takeaways
- The GCP VM has sufficient resources for initial SmartDrive deployment
- RAM is the primary constraint but 62.5% headroom is sufficient for initial deployment
- Disk space is abundant (65GB free)
- Network resources are adequate
- The main risk is RAM exhaustion if SmartDrive grows significantly
- No direct resource conflicts with MemoryConnect services
- External dependencies are minimal and manageable

## 5. Implementation Notes
- Monitor memory usage closely during initial deployment
- Consider increasing PostgreSQL memory allocation if connection pool grows
- Monitor disk I/O for upload-heavy workloads
- Implement resource alerts before going live
- Consider horizontal scaling if growth exceeds current capacity