// models/Notification.js

module.exports = (sequelize, DataTypes) => {
    const Notification = sequelize.define('Notification', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        recipient_type: {
            type: DataTypes.ENUM('learner', 'instructor', 'admin'),
            allowNull: false
        },
        recipient_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        type: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        payload: {
            type: DataTypes.JSONB,
            defaultValue: {}
        },
        scheduled_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        sent_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        read_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        status: {
            type: DataTypes.ENUM('pending', 'sent', 'failed', 'read'),
            defaultValue: 'pending'
        }
    }, {
        timestamps: true,
        underscored: true,
        tableName: 'notifications',
        createdAt: 'created_at',
        updatedAt: false
    });

    return Notification;
};

