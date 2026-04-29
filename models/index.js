const Sequelize = require('sequelize');
const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
    host: process.env.DB_HOST,
    dialect: 'postgres', // Change this if you're using another DB (e.g., 'mysql', 'sqlite', 'mariadb', etc.)
    logging: false, // Disable logging; useful for debugging
});


const db = {};

// Load models
db.Learner = require('./Learner')(sequelize, Sequelize.DataTypes);
db.Package = require('./Package')(sequelize, Sequelize.DataTypes);
db.LearnerPackage = require('./LearnerPackage')(sequelize, Sequelize.DataTypes);

// Setup associations
Object.keys(db).forEach(modelName => {
    if (db[modelName].associate) {
        db[modelName].associate(db);
    }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
