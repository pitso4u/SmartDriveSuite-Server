// models/Package.js

module.exports = (sequelize, DataTypes) => {
    const Package = sequelize.define('Package', {
        package_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false
        },
        description: {
            type: DataTypes.STRING
        },
        total_days: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        expiry_days: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        total_tests: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        price: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false
        }
    }, {
        timestamps: false,
        tableName: 'packages'
    });

    // Associations
    Package.associate = (models) => {
        Package.hasMany(models.LearnerPackage, {
            foreignKey: 'package_id',
            as: 'learnerPackages'
        });
    };

    return Package;
};
