// models/Category.js
import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Message = sequelize.define('Message', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    candidature_id: {
        type: DataTypes.INTEGER
    },
    sender_id: {
        type: DataTypes.INTEGER
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    sent_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'message',
    timestamps: false
});

export default Message;
