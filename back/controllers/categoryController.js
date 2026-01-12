import Category from '../models/Category.js';
import Job from '../models/Jobs.js';
import sequelize from '../config/db.js';

export const addCategory = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }

        const existingCategory = await Category.findOne({ where: { name } });

        if (existingCategory) {
            return res.status(409).json({ error: 'Category already exists' });
        }

        const category = await Category.create({ name });

        res.status(201).json({
            message: 'Category created successfully',
            category
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create category' });
    }
}

export const getAllCategories = async (_req, res) => {
    try {
        console.log('Fetching categories with job counts');
        const categories = await Category.findAll({
            group: ['Categories.id', 'Categories.name'],
            attributes: [
                'id',
                'name',
                [sequelize.fn('COUNT', sequelize.col('jobs.id')), 'jobCount']
            ],
            include: [
                {
                    model: Job,
                    as: 'jobs',
                    attributes: [],
                    required: false
                }
            ],
            group: ['Categories.id', 'Categories.name'],
            order: [['name', 'ASC']]
        });
        const payload = categories.map(category => {
            const plain = category.get({ plain: true });
            return {
                ...plain,
                jobCount: Number(plain.jobCount ?? 0)
            };
        });
        res.status(200).json(payload);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
};