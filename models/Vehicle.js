// models/Vehicle.js

module.exports = (sequelize, DataTypes) => {
    const Vehicle = sequelize.define('Vehicle', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        code: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        plate_number: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true
        },
        current_odometer: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            defaultValue: 0
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
    }, {
        timestamps: true,
        underscored: true,
        tableName: 'vehicles'
    });

    Vehicle.associate = (models) => {
        Vehicle.hasMany(models.Session, {
            foreignKey: 'vehicle_id',
            as: 'sessions'
        });
        Vehicle.hasMany(models.VehicleLog, {
            foreignKey: 'vehicle_id',
            as: 'logs'
        });
    };

    return Vehicle;
};

