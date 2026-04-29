# Plan: Add Category Support to Question Routes

## Current State Analysis

### Database Tables
- **rules**: `question_id`, `question_text`, `image_url`, `has_image`, `option1`, `option2`, `option3`, `correct_option`
- **signs**: `question_id`, `question_text`, `image_url`, `has_image`, `option1`, `option2`, `option3`, `correct_option`
- **controls**: `question_id`, `question_text`, `image_url`, `has_image`, `option1`, `option2`, `option3`, `correct_option`
- **Missing**: `category` column in all three tables

### CSV Template
- `manual_questions_template.csv` includes: `test_id`, `question_number`, `category`, `question_text`, `correct_option`, `image_path`, `option_a`, `option_b`, `option_c`, `notes`
- Categories: `rules`, `signs`, `controls`

### Routes Status
1. **rulesRoutes.js**: No category support
2. **signsRoutes.js**: No category support (has table creation)
3. **controlsRoutes.js**: No category support
4. **questionsRoutes.js**: Adds category dynamically in GET `/` but doesn't store it
5. **questions.js**: Simple fetch, no category

---

## Implementation Plan

### Phase 1: Database Schema Updates

#### 1.1 Create Migration Script
- Add `category VARCHAR(50)` column to `rules` table
- Add `category VARCHAR(50)` column to `signs` table  
- Add `category VARCHAR(50)` column to `controls` table
- Set default values based on table name (rules='rules', signs='signs', controls='controls')
- Make category NOT NULL with default

#### 1.2 Update Table Creation in signsRoutes.js
- Modify `createTableQuery` to include `category VARCHAR(50) DEFAULT 'signs'`

---

### Phase 2: Update Individual Route Files

#### 2.1 rulesRoutes.js
**POST `/`** - Create rule
- Add `category` to request body destructuring
- Add `category` to INSERT statement
- Default to 'rules' if not provided

**GET `/`** - Get all rules
- Already returns all columns (will include category)

**GET `/:id`** - Get specific rule
- Already returns all columns (will include category)

**PUT `/:id`** - Update rule
- Add `category` to request body destructuring
- Add `category` to UPDATE statement

**DELETE `/:id`** - Delete rule
- No changes needed

#### 2.2 signsRoutes.js
**Table Creation**
- Update `createTableQuery` to include `category VARCHAR(50) DEFAULT 'signs'`

**POST `/`** - Create sign
- Add `category` to request body destructuring
- Add `category` to INSERT statement
- Default to 'signs' if not provided

**GET `/`** - Get all signs
- Already returns all columns

**GET `/:id`** - Get specific sign
- Already returns all columns

**PUT `/:id`** - Update sign
- Add `category` to request body destructuring
- Add `category` to UPDATE statement

**DELETE `/:id`** - Delete sign
- No changes needed

#### 2.3 controlsRoutes.js
**POST `/`** - Create control
- Add `category` to request body destructuring
- Add `category` to INSERT statement
- Default to 'controls' if not provided

**GET `/`** - Get all controls
- Already returns all columns

**GET `/:id`** - Get specific control
- Already returns all columns

**PUT `/:id`** - Update control
- Add `category` to request body destructuring
- Add `category` to UPDATE statement

**DELETE `/:id`** - Delete control
- No changes needed

---

### Phase 3: Update General Questions Routes

#### 3.1 questionsRoutes.js
**GET `/`** - Get all questions
- Already adds category dynamically, but should use stored category from DB

**POST `/`** and **POST `/:type`** - Create question
- Add `category` to request body
- Use provided category or default based on type
- Add `category` to INSERT statement

**PUT `/:id`** - Update question
- Add `category` to request body
- Add `category` to UPDATE statement
- Use category to determine table if not provided

**PUT `/:type/:id`** - Update question by type
- Add `category` to request body
- Add `category` to UPDATE statement

**DELETE `/:id`** and **DELETE `/:type/:id`**
- No changes needed (category not relevant for delete)

---

### Phase 4: Validation & Constraints

#### 4.1 Category Validation
- Valid categories: `'rules'`, `'signs'`, `'controls'`
- Add validation function to check category matches table
- Return 400 error if category doesn't match table type

#### 4.2 Data Consistency
- Ensure category in request matches the table being used
- For rulesRoutes: category should be 'rules' (or default)
- For signsRoutes: category should be 'signs' (or default)
- For controlsRoutes: category should be 'controls' (or default)

---

### Phase 5: Testing Checklist

- [ ] Create rule with category
- [ ] Create sign with category
- [ ] Create control with category
- [ ] Update rule with category
- [ ] Update sign with category
- [ ] Update control with category
- [ ] GET all questions returns category
- [ ] GET by ID returns category
- [ ] Category defaults correctly when not provided
- [ ] Category validation works
- [ ] Migration script runs successfully

---

## Implementation Order

1. **Create database migration script** (add category columns)
2. **Update signsRoutes.js** (table creation + CRUD)
3. **Update rulesRoutes.js** (CRUD operations)
4. **Update controlsRoutes.js** (CRUD operations)
5. **Update questionsRoutes.js** (general endpoints)
6. **Test all endpoints**
7. **Update documentation**

---

## Notes

- Category should be optional in requests (defaults to table name)
- Category should be required in database (NOT NULL with default)
- Category helps with filtering and organization
- CSV import should map category to correct table
- Consider adding category index for performance if filtering is common



