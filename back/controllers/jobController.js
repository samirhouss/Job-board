import Job from '../models/Jobs.js';
import Category from '../models/Category.js';
import Company from '../models/Company.js';

export const createJob = async (req, res) => {
    try {
        const {
            title,
            description,
            location,
            salary,
            duration,
            remote,
            foodTicket,
            category_id
        } = req.body;

        if (!title || !category_id) {
            return res.status(400).json({ error: 'Title and category are required' });
        }

        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        if (!req.user.company_id) {
            return res.status(400).json({ error: 'You must register a company before creating jobs' });
        }

        const category = await Category.findByPk(category_id);
        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        const company = await Company.findByPk(req.user.company_id);
        if (!company) {
            return res.status(404).json({ error: 'Company not found' });
        }

        const job = await Job.create({
            title,
            description: description ?? null,
            location: location ?? null,
            salary: salary ?? null,
            duration: duration ?? null,
            remote: remote ?? null,
            foodTicket: typeof foodTicket === 'boolean' ? foodTicket : false,
            isValidated: false,
            category_id,
            company_id: company.id
        });

        const jobWithRelations = await Job.findByPk(job.id, {
            include: [
                { model: Category, as: 'category' },
                { model: Company, as: 'company' }
            ]
        });

        res.status(201).json({
            message: 'Job created successfully',
            job: jobWithRelations
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create job' });
    }
};

export const getAllJobs = async (req, res) => {
    try {
        const jobs = await Job.findAll({
            include: [
                { model: Company, as: 'company' },
                { model: Category, as: 'category' }
            ],
            where: { isValidated: true },
            order: [['id', 'DESC']]
        });
        res.json(jobs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const getJobById = async (req, res) => {
    try {
        const job = await Job.findByPk(req.params.id, {
            include: [
                { model: Company, as: 'company' },
                { model: Category, as: 'category' }
            ]
        });
        if (!job) return res.status(404).json({ error: 'Job not found' });
        res.json(job);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const updateJob = async (req, res) => {
    try {
        const job = await Job.findByPk(req.params.id);
        if (!job) return res.status(404).json({ error: 'Job not found' });

        await job.update(req.body);
        res.json({ message: 'Job updated successfully', job });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const deleteJob = async (req, res) => {
    try {
        const job = await Job.findByPk(req.params.id);
        if (!job) return res.status(404).json({ error: 'Job not found' });

        await job.destroy();
        res.json({ message: 'Job deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
