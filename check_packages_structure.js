const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5003; // Use different port

// Middleware
app.use(cors());
app.use(express.json());

// Import the database connection
const { query } = require('./db');

// Check packages table structure
app.get('/api/check-packages-structure', async (req, res) => {
    try {
        console.log('🔍 Checking packages table structure...');
        
        // Get table structure
        const structureResult = await query(`
            SELECT column_name, data_type, is_nullable 
            FROM information_schema.columns 
            WHERE table_name = 'packages' 
            ORDER BY ordinal_position
        `);
        
        console.log('Table structure:', structureResult.rows);
        
        // Get sample data
        const dataResult = await query('SELECT * FROM packages LIMIT 5');
        console.log('Sample data:', dataResult.rows);
        
        res.status(200).json({
            success: true,
            structure: structureResult.rows,
            sampleData: dataResult.rows
        });
        
    } catch (error) {
        console.error('❌ Error checking packages structure:', error);
        res.status(500).json({
            success: false,
            message: 'Error checking packages structure',
            error: error.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Package structure check server running on http://localhost:${PORT}`);
    console.log('📡 Available endpoints:');
    console.log('   - GET /api/check-packages-structure');
});
