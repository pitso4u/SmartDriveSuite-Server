// models/VehicleLog.js

module.exports = (sequelize, DataTypes) => {
    const VehicleLog = sequelize.define('VehicleLog', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        vehicle_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'vehicles',
                key: 'id'
            }
        },
        instructor_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'instructors',
                key: 'instructor_id'
            }
        },
        session_id: {
            type: DataTypes.UUID,
            allowNull: true,
            references: {
                model: 'sessions',
                key: 'id'
            }
        },
        timestamp: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        },
        odometer_reading: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false
        },
        note: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    }, {
        timestamps: true,
        underscored: true,
        tableName: 'vehicle_logs',
        createdAt: 'created_at',
        updatedAt: false
    });

    VehicleLog.associate = (models) => {
        VehicleLog.belongsTo(models.Vehicle, {
            foreignKey: 'vehicle_id',
            as: 'vehicle'
        });
        VehicleLog.belongsTo(models.Session, {
            foreignKey: 'session_id',
            as: 'session'
        });
    };

    return VehicleLog;
};

