module.exports = (sequelize, DataTypes) => {
    const LearnerPackage = sequelize.define('LearnerPackage', {
        learner_package_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        learner_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        package_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        remaining_classes: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        remaining_tests: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        start_date: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        end_date: {
            type: DataTypes.DATE,
        },
    }, {
        timestamps: false,
        tableName: 'learner_packages',
    });

    // Associations
    LearnerPackage.associate = (models) => {
        LearnerPackage.belongsTo(models.Learner, {
            foreignKey: 'learner_id',
            as: 'learner',
        });
        LearnerPackage.belongsTo(models.Package, {
            foreignKey: 'package_id',
            as: 'package',
        });
    };

    return LearnerPackage;
};
