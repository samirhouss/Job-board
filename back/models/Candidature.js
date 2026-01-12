// models/User.js
import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Candidature = sequelize.define('Candidature', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    job_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'EN_ATTENTE'
    },
    cv_path: {
        type: DataTypes.STRING(255),
    },
        cover_letter_path: {
        type: DataTypes.STRING(255),
    }
}, {
    tableName: 'candidatures',
    timestamps: false
});

export default Candidature;
