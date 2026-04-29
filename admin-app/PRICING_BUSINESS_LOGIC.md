# SmartDrive Pricing Business Logic

## Overview
SmartDrive offers two distinct types of training:
1. **Learner's License** - Theory training for learner's license test
2. **Driver's License** - Practical driving lessons for license test

---

## 1. Learner's License (Theory Training)

### Pricing Structure
- **Rate**: R20 per day
- **Package-based**: Fixed duration packages only

### Available Packages
| Package | Duration | Price | Calculation |
|---------|----------|-------|-------------|
| Basic   | 5 days   | R100  | 5 × R20     |
| Standard| 10 days  | R200  | 10 × R20    |
| Premium | 20 days  | R300  | 20 × R20    |

### Business Rules
- ✅ Fixed packages only (no custom durations)
- ✅ Simple linear pricing (R20/day)
- ✅ No discounts
- ✅ Attendance tracking daily
- ✅ Same pricing for all (no license code variations)

---

## 2. Driver's License (Practical Driving)

### Pricing Structure
- **Rate**: Varies by license code
- **Flexible**: Can purchase any number of lessons
- **Duration**: 1 lesson = 1 hour
- **Discounts**: Bulk purchase discounts available

### Per-Lesson Rates
| License Code | Price per Lesson |
|--------------|------------------|
| Code 08      | R200             |
| Code 10      | R250             |
| Code 14      | R300             |

### Discount Structure
- **10 Lessons**: R500 discount (all license codes)

### Pricing Examples (Code 08)

| Lessons | Calculation | Discount | Final Price |
|---------|-------------|----------|-------------|
| 1       | 1 × R200    | R0       | **R200**    |
| 5       | 5 × R200    | R0       | **R1,000**  |
| 10      | 10 × R200   | -R500    | **R1,500**  |
| 15      | 15 × R200   | -R500    | **R2,500**  |
| 20      | 20 × R200   | -R500    | **R3,500**  |

**Note**: Discount applies once at 10+ lessons, not per batch.

### Business Rules
- ✅ Flexible lesson quantities (not package-based)
- ✅ Different rates per license code
- ✅ Discount at 10 lessons threshold
- ✅ Lessons can be purchased in increments
- ✅ Track lessons completed vs purchased

---

## Database Schema

### Enrollments Table
```sql
enrollments (
  enrollment_id       SERIAL PRIMARY KEY,
  learner_id          INTEGER,
  enrollment_type     VARCHAR(50),  -- 'learners_license' or 'drivers_license'
  license_code        VARCHAR(50),
  package_id          INTEGER,      -- NULL for driver's license
  total_lessons_purchased INTEGER,
  lessons_completed   INTEGER,
  total_amount        DECIMAL(10,2),
  amount_paid         DECIMAL(10,2),
  balance             DECIMAL(10,2),
  status              VARCHAR(50)
)
```

### Course Pricing Table
```sql
course_pricing (
  pricing_id              SERIAL PRIMARY KEY,
  package_name            VARCHAR(255),
  license_code            VARCHAR(50),
  course_type             VARCHAR(50),  -- 'learners_license' or 'drivers_license'
  number_of_lessons       INTEGER,      -- For learner's packages
  price                   DECIMAL(10,2),-- For learner's packages
  price_per_lesson        DECIMAL(10,2),-- For driver's per-lesson
  discount_at_10_lessons  DECIMAL(10,2),-- Discount for 10+ lessons
  is_active               BOOLEAN
)
```

---

## Enrollment Workflow

### Learner's License Workflow
1. Select "Learner's License" enrollment type
2. Choose package (5, 10, or 20 days)
3. Price auto-calculated based on package
4. Record attendance daily
5. Track progress toward test

### Driver's License Workflow
1. Select "Driver's License" enrollment type
2. Select license code (Code 08/10/14)
3. Enter number of lessons to purchase
4. System calculates:
   - Base price = lessons × rate
   - If lessons >= 10: Apply R500 discount
   - Final price = base - discount
5. Record lesson completion
6. Can purchase more lessons later

---

## Payment Structure

### For Both Types
- Payments link to enrollment
- Track: amount paid, balance, status
- Support partial payments
- Receipt generation

### Balance Calculation
```
Balance = Total Amount - Amount Paid
```

### Status Updates
- **Active**: Currently enrolled, has balance or attending
- **Completed**: Finished all lessons/days, balance = 0
- **Suspended**: Has balance, not attending
- **Cancelled**: Enrollment cancelled

---

## Implementation Notes

1. **Two-Column Dropdown**: 
   - Enrollment form shows two sections
   - "Learner's License Packages" vs "Driver's License Lessons"

2. **Dynamic Pricing**:
   - Learner's: Show fixed package prices
   - Driver's: Calculate as user enters lesson quantity

3. **Discount Display**:
   - Show discount eligibility message
   - "Buy 10 lessons and save R500!"

4. **Search & Filter**:
   - Filter by enrollment type
   - Separate reports for each type

---

## Future Enhancements

- [ ] Multiple discount tiers (10, 20, 30 lessons)
- [ ] Seasonal promotions
- [ ] Loyalty discounts
- [ ] Group booking discounts
- [ ] Referral bonuses

