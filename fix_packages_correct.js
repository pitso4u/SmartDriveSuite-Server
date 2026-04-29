const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5004; // Use different port

// Middleware
app.use(cors());
app.use(express.json());

// Import the database connection
const { query } = require('./db');

// Fix packages endpoint with correct column names
app.post('/api/fix-packages', async (req, res) => {
    try {
        console.log('🔧 Fixing packages with correct column names...');
        
        // Check current packages
        const currentResult = await query('SELECT * FROM packages ORDER BY id');
        console.log('Current packages:', currentResult.rows);
        
        // Update packages with proper durations
        const packageUpdates = [
            { name: 'Starter Pack', duration_days: 5, tests_included: 10 },
            { name: 'Basic Pack', duration_days: 10, tests_included: 20 },
            { name: 'Essential Pack', duration_days: 20, tests_included: 40 },
            { name: 'Premium Pack', duration_days: 5, tests_included: 15 },
            { name: 'Standard Pack', duration_days: 10, tests_included: 25 },
            { name: 'Advanced Pack', duration_days: 20, tests_included: 50 }
        ];
        
        const updateResults = [];
        
        for (const pkg of packageUpdates) {
            const updateQuery = `
                UPDATE packages 
                SET duration_days = $1, tests_included = $2 
                WHERE name = $3
            `;
            
            const result = await query(updateQuery, [pkg.duration_days, pkg.tests_included, pkg.name]);
            
            if (result.rowCount > 0) {
                updateResults.push(`✅ Updated ${pkg.name}: ${pkg.duration_days} days, ${pkg.tests_included} tests`);
                console.log(`✅ Updated ${pkg.name}: ${pkg.duration_days} days, ${pkg.tests_included} tests`);
            } else {
                updateResults.push(`⚠️  Package not found: ${pkg.name}`);
                console.log(`⚠️  Package not found: ${pkg.name}`);
            }
        }
        
        // Check updated packages
        const updatedResult = await query('SELECT * FROM packages ORDER BY id');
        console.log('Updated packages:', updatedResult.rows);
        
        res.status(200).json({
            success: true,
            message: 'Packages updated successfully',
            updates: updateResults,
            packages: updatedResult.rows
        });
        
    } catch (error) {
        console.error('❌ Error fixing packages:', error);
        res.status(500).json({
            success: false,
            message: 'Error fixing packages',
            error: error.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Package fix server (correct columns) running on http://localhost:${PORT}`);
    console.log('📡 Available endpoints:');
    console.log('   - POST /api/fix-packages (to fix package durations)');
});
