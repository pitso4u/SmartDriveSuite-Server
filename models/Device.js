// models/Device.js

module.exports = (sequelize, DataTypes) => {
    const Device = sequelize.define('Device', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        user_type: {
            type: DataTypes.ENUM('learner', 'instructor', 'admin'),
            allowNull: false
        },
        device_token: {
            type: DataTypes.STRING(500),
            allowNull: false
        },
        device_type: {
            type: DataTypes.ENUM('ios', 'android', 'web'),
            allowNull: true
        },
        device_name: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        app_version: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        os_version: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        },
        last_active_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        }
    }, {
        timestamps: true,
        underscored: true,
        tableName: 'devices',
        indexes: [
            {
                unique: true,
                fields: ['user_id', 'user_type', 'device_token']
            }
        ]
    });

    return Device;
};

