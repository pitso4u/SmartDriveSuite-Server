const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5002; // Use different port to avoid conflicts

// Middleware
app.use(cors());
app.use(express.json());

// Import the database connection
const { query } = require('./db');

// Fix packages endpoint
app.post('/api/fix-packages', async (req, res) => {
    try {
        console.log('🔧 Fixing packages...');
        
        // Check current packages
        const currentResult = await query('SELECT * FROM packages ORDER BY package_id');
        console.log('Current packages:', currentResult.rows);
        
        // Update packages with proper durations
        const packageUpdates = [
            { name: 'Starter Pack', duration: 5, tests: 10 },
            { name: 'Basic Pack', duration: 10, tests: 20 },
            { name: 'Essential Pack', duration: 20, tests: 40 },
            { name: 'Premium Pack', duration: 5, tests: 15 },
            { name: 'Standard Pack', duration: 10, tests: 25 },
            { name: 'Advanced Pack', duration: 20, tests: 50 }
        ];
        
        const updateResults = [];
        
        for (const pkg of packageUpdates) {
            const updateQuery = `
                UPDATE packages 
                SET duration = $1, tests_included = $2 
                WHERE name = $3
            `;
            
            const result = await query(updateQuery, [pkg.duration, pkg.tests, pkg.name]);
            
            if (result.rowCount > 0) {
                updateResults.push(`✅ Updated ${pkg.name}: ${pkg.duration} days, ${pkg.tests} tests`);
                console.log(`✅ Updated ${pkg.name}: ${pkg.duration} days, ${pkg.tests} tests`);
            } else {
                updateResults.push(`⚠️  Package not found: ${pkg.name}`);
                console.log(`⚠️  Package not found: ${pkg.name}`);
            }
        }
        
        // Check updated packages
        const updatedResult = await query('SELECT * FROM packages ORDER BY package_id');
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

// Get packages endpoint
app.get('/api/packages', async (req, res) => {
    try {
        const result = await query('SELECT * FROM packages ORDER BY package_id');
        res.status(200).json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        console.error('❌ Error fetching packages:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching packages',
            error: error.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Package fix server running on http://localhost:${PORT}`);
    console.log('📡 Available endpoints:');
    console.log('   - POST /api/fix-packages (to fix package durations)');
    console.log('   - GET /api/packages (to check current packages)');
});
