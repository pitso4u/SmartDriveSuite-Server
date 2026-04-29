// models/Session.js

module.exports = (sequelize, DataTypes) => {
    const Session = sequelize.define('Session', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        learner_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'learners',
                key: 'learner_id'
            }
        },
        instructor_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'instructors',
                key: 'instructor_id'
            }
        },
        vehicle_id: {
            type: DataTypes.UUID,
            allowNull: true,
            references: {
                model: 'vehicles',
                key: 'id'
            }
        },
        start_time: {
            type: DataTypes.DATE,
            allowNull: false
        },
        end_time: {
            type: DataTypes.DATE,
            allowNull: true
        },
        start_km: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false
        },
        end_km: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true
        },
        total_km: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true
        },
        total_time: {
            type: DataTypes.STRING, // PostgreSQL INTERVAL stored as string
            allowNull: true
        },
        activity_log: {
            type: DataTypes.JSONB,
            defaultValue: []
        },
        status: {
            type: DataTypes.ENUM('started', 'paused', 'completed', 'cancelled'),
            defaultValue: 'started'
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        device_id: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        client_id: {
            type: DataTypes.UUID,
            allowNull: true
        },
        synced_at: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        timestamps: true,
        underscored: true,
        tableName: 'sessions'
    });

    Session.associate = (models) => {
        Session.belongsTo(models.Learner, {
            foreignKey: 'learner_id',
            as: 'learner'
        });
        // Note: We'll need to create an Instructor model or reference it properly
    };

    return Session;
};

