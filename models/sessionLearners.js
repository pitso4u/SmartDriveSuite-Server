module.exports = (sequelize, DataTypes) => {
    const SessionLearners = sequelize.define('SessionLearners', {
        session_id: {
            type: DataTypes.INTEGER,
            references: {
                model: 'Schedule',
                key: 'schedule_id',
            },
        },
        learner_id: {
            type: DataTypes.INTEGER,
            references: {
                model: 'Learners',
                key: 'learner_id',
            },
        },
    }, {
        tableName: 'session_learners',
        timestamps: false,
    });

    return SessionLearners;
};
