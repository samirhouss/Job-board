// models/Category.js
import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Category = sequelize.define('Categories', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false
    }
}, {
    tableName: 'categories',
    timestamps: false
});

export default Category;
