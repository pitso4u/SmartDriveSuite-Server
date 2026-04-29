// models/Learner.js

module.exports = (sequelize, DataTypes) => {
    const Learner = sequelize.define('Learner', {
        learner_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        username: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false
        },
        full_name: {
            type: DataTypes.STRING,
            allowNull: false
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true
        },
        address: {
            type: DataTypes.STRING,
            allowNull: true
        },
        contact_number: {
            type: DataTypes.STRING,
            allowNull: true
        },
        active_package_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        id_number: {
            type: DataTypes.STRING,
            allowNull: true
        },
        package_type: {
            type: DataTypes.STRING,
            allowNull: true
        },
        status: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: 'Active'
        },
        registration_date: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: DataTypes.NOW
        }
    }, {
        timestamps: false,
        tableName: 'learners'
    });

    // Associations
    Learner.associate = (models) => {
        Learner.hasMany(models.LearnerPackage, {
            foreignKey: 'learner_id',
            as: 'learnerPackages'
        });
    };

    return Learner;
};
