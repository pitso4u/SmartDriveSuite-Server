// models/AuditLog.js

module.exports = (sequelize, DataTypes) => {
    const AuditLog = sequelize.define('AuditLog', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        user_type: {
            type: DataTypes.ENUM('learner', 'instructor', 'admin'),
            allowNull: true
        },
        action: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        object_type: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        object_id: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        meta: {
            type: DataTypes.JSONB,
            defaultValue: {}
        },
        ip_address: {
            type: DataTypes.STRING(45),
            allowNull: true
        },
        user_agent: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        timestamp: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
            allowNull: false
        }
    }, {
        timestamps: false,
        tableName: 'audit_logs'
    });

    return AuditLog;
};

