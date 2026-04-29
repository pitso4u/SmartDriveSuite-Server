const db = require('../db');
const logger = require('../logger');

async function addSampleVehicles() {
    try {
        console.log('Adding sample vehicles...');
        
        const vehicles = [
            // Code 08 Vehicles (Light Motor Vehicles)
            {
                registration_number: 'CA 123-456',
                vehicle_code: 'Code 08',
                make: 'Toyota',
                model: 'Corolla',
                year: 2022,
                status: 'Active',
                current_km: 45000,
                last_service_km: 40000,
                next_service_km: 50000,
                service_interval_km: 10000
            },
            {
                registration_number: 'CA 789-012',
                vehicle_code: 'Code 08',
                make: 'Volkswagen',
                model: 'Polo',
                year: 2021,
                status: 'Active',
                current_km: 32000,
                last_service_km: 30000,
                next_service_km: 40000,
                service_interval_km: 10000
            },
            
            // Code 10 Vehicles (Light Trucks)
            {
                registration_number: 'CA 345-678',
                vehicle_code: 'Code 10',
                make: 'Isuzu',
                model: 'KB 250',
                year: 2020,
                status: 'Active',
                current_km: 78000,
                last_service_km: 75000,
                next_service_km: 85000,
                service_interval_km: 10000
            },
            {
                registration_number: 'CA 901-234',
                vehicle_code: 'Code 10',
                make: 'Toyota',
                model: 'Hilux',
                year: 2021,
                status: 'Active',
                current_km: 52000,
                last_service_km: 50000,
                next_service_km: 60000,
                service_interval_km: 10000
            },
            
            // Code 14 Vehicles (Heavy Trucks)
            {
                registration_number: 'CA 567-890',
                vehicle_code: 'Code 14',
                make: 'Mercedes-Benz',
                model: 'Actros',
                year: 2019,
                status: 'Active',
                current_km: 125000,
                last_service_km: 120000,
                next_service_km: 130000,
                service_interval_km: 10000
            },
            {
                registration_number: 'CA 234-567',
                vehicle_code: 'Code 14',
                make: 'Volvo',
                model: 'FH16',
                year: 2020,
                status: 'Active',
                current_km: 98000,
                last_service_km: 95000,
                next_service_km: 105000,
                service_interval_km: 10000
            }
        ];

        for (const vehicle of vehicles) {
            // Check if vehicle already exists
            const existing = await db.query(
                'SELECT * FROM vehicles WHERE registration_number = $1',
                [vehicle.registration_number]
            );

            if (existing.rows.length === 0) {
                await db.query(
                    `INSERT INTO vehicles (
                        registration_number, vehicle_code, make, model, year, 
                        status, current_km, last_service_km, next_service_km, service_interval_km
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
                    [
                        vehicle.registration_number,
                        vehicle.vehicle_code,
                        vehicle.make,
                        vehicle.model,
                        vehicle.year,
                        vehicle.status,
                        vehicle.current_km,
                        vehicle.last_service_km,
                        vehicle.next_service_km,
                        vehicle.service_interval_km
                    ]
                );
                console.log(`✓ Added vehicle: ${vehicle.registration_number} (${vehicle.vehicle_code})`);
            } else {
                console.log(`⊘ Vehicle already exists: ${vehicle.registration_number}`);
            }
        }

        console.log('\n✓ Sample vehicles added successfully!');
        console.log('\nSummary:');
        console.log('- Code 08 (Light Motor): 2 vehicles');
        console.log('- Code 10 (Light Trucks): 2 vehicles');
        console.log('- Code 14 (Heavy Trucks): 2 vehicles');
        console.log('Total: 6 vehicles\n');
        
        process.exit(0);
    } catch (error) {
        console.error('Error adding sample vehicles:', error);
        logger.error('Error adding sample vehicles:', error);
        process.exit(1);
    }
}

addSampleVehicles();
