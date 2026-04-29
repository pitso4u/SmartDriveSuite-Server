# Enhanced Database Schema Implementation Guide

## Overview
This guide will help you safely implement the enhanced database schema for your SmartDriveSuite admin application.

## Prerequisites
- ✅ Your existing database is backed up
- ✅ You have database admin access
- ✅ You're running MySQL/MariaDB
- ✅ Your existing tables are working properly

## Implementation Steps

### Step 1: Backup Your Database
```bash
# Create a backup before making changes
mysqldump -u your_username -p your_database_name > backup_before_enhancement.sql
```

### Step 2: Execute the Enhanced Schema
```bash
# Run the enhanced schema script
mysql -u your_username -p your_database_name < enhanced_database_schema.sql
```

### Step 3: Verify Implementation
Run these queries to verify everything was created successfully:

```sql
-- Check new tables were created
SHOW TABLES LIKE '%vehicle%';
SHOW TABLES LIKE '%enrollment%';
SHOW TABLES LIKE '%payment%';
SHOW TABLES LIKE '%lesson_detail%';
SHOW TABLES LIKE '%license%';
SHOW TABLES LIKE '%test_booking%';
SHOW TABLES LIKE '%notification%';
SHOW TABLES LIKE '%pricing%';

-- Check views were created
SHOW FULL TABLES WHERE Table_type = 'VIEW';

-- Check pricing data was inserted
SELECT * FROM course_pricing;
SELECT * FROM lesson_pricing;
SELECT * FROM special_courses;
```

## What's Been Added

### 🚗 Vehicle Management (3 tables)
- **vehicles** - Fleet registry with maintenance tracking
- **daily_vehicle_logs** - Morning/evening KM tracking
- **vehicle_maintenance** - Service history and costs

### 💰 Financial Management (3 tables)
- **enrollments** - Links learners to packages with payment tracking
- **payments** - Receipt tracking with unique numbers
- **daily_cashup** - Daily reconciliation with variance detection

### 📚 Enhanced Lesson Tracking (1 table)
- **lesson_details** - Links to existing schedules + adds KM & signatures

### 🆔 License Tracking (1 table)
- **learners_license_info** - Auto-calculates expiry status

### 📝 Test Management (1 table)
- **test_bookings** - Instructor approval + results tracking

### 📧 Communication (1 table)
- **notifications** - Email/WhatsApp log

### 💵 Pricing Configuration (3 tables)
- **course_pricing** - Packages from pamphlet
- **lesson_pricing** - Individual lesson rates
- **special_courses** - Learners classes, Forklift, etc.

## Modified Existing Tables

### schedules table
- Added `vehicle_id` (links to vehicles)
- Added `receipt_verified` (boolean)
- Added `receipt_number` (varchar)

### instructors table
- Added `license_types` (SET of license codes)
- Added `hourly_rate` (decimal)

### learners table
- Added `learners_license_number` (varchar)
- Added `learners_license_expiry` (date)

## New Views for Dashboard

1. **vw_daily_vehicle_utilization** - Vehicle usage tracking
2. **vw_outstanding_balances** - Payment tracking
3. **vw_expiring_licenses** - License expiry warnings
4. **vw_daily_cash_summary** - Daily financial summary
5. **vw_instructor_daily_schedule** - Instructor schedules
6. **vw_vehicles_due_maintenance** - Maintenance alerts
7. **vw_receptionist_daily_checklist** - Daily tasks

## Initial Data Loaded

### Pricing Data (from your pamphlet)
- **Code 08**: Package 2 (20 lessons, R3500), Package 3 (40 lessons, R6500)
- **Code 10**: Package 2 (20 lessons, R4500), Package 3 (40 lessons, R7000)
- **Code 14**: Package 2 (20 lessons, R7000), Package 3 (40 lessons, R12000)
- **Individual lessons**: Various quantities with bulk discounts
- **Special courses**: Learners license classes, Forklift, Dangerous Goods

## Next Steps

### 1. Update Your Admin App
You'll need to update your React admin app to work with the new schema:

- Add new API endpoints for the new tables
- Update existing forms to include new fields
- Create new management pages for vehicles, payments, etc.

### 2. Test the New Features
- Create a test vehicle
- Add a test enrollment
- Process a test payment
- Verify the views work correctly

### 3. Train Your Staff
- Show receptionists the new daily checklist view
- Train instructors on the new lesson details tracking
- Explain the new payment and enrollment workflow

## Troubleshooting

### If you get foreign key errors:
```sql
-- Check if existing data conflicts
SELECT * FROM schedules WHERE vehicle_id IS NOT NULL;
SELECT * FROM learners WHERE learners_license_number IS NOT NULL;
```

### If you get duplicate key errors:
```sql
-- Check for existing data
SELECT * FROM course_pricing;
SELECT * FROM lesson_pricing;
```

### If views don't work:
```sql
-- Recreate views individually
DROP VIEW IF EXISTS vw_daily_vehicle_utilization;
-- Then recreate from the script
```

## Rollback Plan
If you need to rollback:
```bash
# Restore from backup
mysql -u your_username -p your_database_name < backup_before_enhancement.sql
```

## Support
If you encounter any issues:
1. Check the MySQL error logs
2. Verify all foreign key constraints
3. Ensure your existing data is compatible
4. Test with a small dataset first

---

**Success!** Your enhanced database schema is now ready to support:
- ✅ Vehicle fleet management
- ✅ Financial tracking and reconciliation
- ✅ Enhanced lesson tracking with signatures
- ✅ License expiry monitoring
- ✅ Test booking and results
- ✅ Automated notifications
- ✅ Flexible pricing configuration

