const db = require('../db');

async function checkVehicles() {
    try {
        const result = await db.query('SELECT * FROM vehicles ORDER BY vehicle_id');
        console.log('\n=== VEHICLES IN DATABASE ===\n');
        
        if (result.rows.length === 0) {
            console.log('❌ No vehicles found in database!');
        } else {
            console.log(`✓ Found ${result.rows.length} vehicles:\n`);
            result.rows.forEach((vehicle, index) => {
                console.log(`${index + 1}. ${vehicle.registration_number} - ${vehicle.make} ${vehicle.model} (${vehicle.vehicle_code})`);
                console.log(`   Status: ${vehicle.status}, KM: ${vehicle.current_km}`);
                console.log('');
            });
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error checking vehicles:', error.message);
        process.exit(1);
    }
}

checkVehicles();
