import bcrypt from 'bcrypt';
import User from '../../models/User.js';
import Job from '../../models/Jobs.js';
import Company from '../../models/Company.js';
import Category from '../../models/Category.js';
import Candidature from '../../models/Candidature.js';
import Message from '../../models/Message.js';

//  USER MANAGEMENT
export const createUser = async (req, res) => {
    try {
        const { firstname, lastname, email, password, role, company_id } = req.body;

        if (!firstname || !lastname || !email || !password) {
            return res.status(400).json({ error: 'Firstname, lastname, email and password are required' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            firstname,
            lastname,
            email,
            password: hashedPassword,
            role: role ?? null,
            company_id: company_id ?? null
        });

        const createdUser = await User.findByPk(newUser.id, {
            attributes: { exclude: ['password'] },
            include: [
                { model: Company, as: 'company', attributes: ['id', 'name'] }
            ]
        });

        res.status(201).json({ message: 'User created successfully', user: createdUser });
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({ error: 'Email already in use' });
        }
        res.status(500).json({ error: error.message });
    }
};

export const getAllUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: { exclude: ['password'] },
            include: [
                { model: Company, as: 'company', attributes: ['id', 'name'] }
            ]
        });
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const getUserById = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id, {
            attributes: { exclude: ['password'] },
            include: [
                { model: Company, as: 'company', attributes: ['id', 'name'] }
            ]
        });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const updateUser = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        await user.update(req.body);
        const updatedUser = await User.findByPk(user.id, {
            attributes: { exclude: ['password'] },
            include: [
                { model: Company, as: 'company', attributes: ['id', 'name'] }
            ]
        });

        res.json({ message: 'User updated successfully', user: updatedUser });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const deleteUser = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        await user.destroy();
        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

//  JOB MANAGEMENT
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
            isValidated = false,
            company_id,
            category_id
        } = req.body;

        if (!title || !company_id || !category_id) {
            return res.status(400).json({ error: 'Title, company_id and category_id are required' });
        }

        const company = await Company.findByPk(company_id);
        if (!company) {
            return res.status(404).json({ error: 'Company not found' });
        }

        const category = await Category.findByPk(category_id);
        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        const job = await Job.create({
            title,
            description: description ?? null,
            location: location ?? null,
            salary: salary ?? null,
            duration: duration ?? null,
            remote: remote ?? null,
            foodTicket: foodTicket ?? false,
            isValidated: Boolean(isValidated),
            company_id,
            category_id
        });

        const jobWithRelations = await Job.findByPk(job.id, {
            include: [
                { model: Company, as: 'company' },
                { model: Category, as: 'category' }
            ]
        });

        res.status(201).json({
            message: 'Job created successfully',
            job: jobWithRelations
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const getAllJobs = async (req, res) => {
    try {
        const jobs = await Job.findAll({
            include: [
                { model: Company, as: 'company' },
                { model: Category, as: 'category' }
            ]
        });
        res.json(jobs);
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

export const getJobById = async (req, res) => {
    try {
        console.log(`🔎 Admin request job detail id=${req.params.id}`);
        const job = await Job.findByPk(req.params.id, {
            include: [
                { model: Company, as: 'company' },
                { model: Category, as: 'category' }
            ]
        });
        if (!job) return res.status(404).json({ error: 'Job not found' });
        console.log(`✅ Job ${job.id} found for admin`);
        res.json(job);
    } catch (error) {
        console.error('❌ Failed to fetch job detail', error);
        res.status(500).json({ error: error.message });
    }
};

// COMPANY MANAGEMENT
export const getAllCompanies = async (req, res) => {
    try {
        const companies = await Company.findAll({
            include: [{ model: Job, as: 'jobs' }]
        });
        res.json(companies);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const updateCompany = async (req, res) => {
    try {
        const company = await Company.findByPk(req.params.id);
        if (!company) return res.status(404).json({ error: 'Company not found' });

        await company.update(req.body);
        res.json({ message: 'Company updated successfully', company });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const deleteCompany = async (req, res) => {
    try {
        const company = await Company.findByPk(req.params.id);
        if (!company) return res.status(404).json({ error: 'Company not found' });

        await company.destroy();
        res.json({ message: 'Company deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// CATEGORY MANAGEMENT
export const getAllCategories = async (req, res) => {
    try {
        const categories = await Category.findAll({
            include: [{ model: Job, as: 'jobs' }]
        });
        res.json(categories);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const createCategory = async (req, res) => {
    try {
        const category = await Category.create(req.body);
        res.status(201).json({ message: 'Category created successfully', category });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const updateCategory = async (req, res) => {
    try {
        const category = await Category.findByPk(req.params.id);
        if (!category) return res.status(404).json({ error: 'Category not found' });

        await category.update(req.body);
        res.json({ message: 'Category updated successfully', category });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const deleteCategory = async (req, res) => {
    try {
        const category = await Category.findByPk(req.params.id);
        if (!category) return res.status(404).json({ error: 'Category not found' });

        await category.destroy();
        res.json({ message: 'Category deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// CANDIDATURE MANAGEMENT
export const getAllCandidatures = async (req, res) => {
    try {
        const candidatures = await Candidature.findAll({
            include: [
                { model: User, as: 'user' },
                { model: Job, as: 'job' }
            ]
        });
        res.json(candidatures);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const updateCandidature = async (req, res) => {
    try {
        const candidature = await Candidature.findByPk(req.params.id);
        if (!candidature) return res.status(404).json({ error: 'Candidature not found' });

        await candidature.update(req.body);
        res.json({ message: 'Candidature updated successfully', candidature });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const deleteCandidature = async (req, res) => {
    try {
        const candidature = await Candidature.findByPk(req.params.id);
        if (!candidature) return res.status(404).json({ error: 'Candidature not found' });

        await candidature.destroy();
        res.json({ message: 'Candidature deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// MESSAGE MANAGEMENT
export const getAllMessages = async (req, res) => {
    try {
        const messages = await Message.findAll({
            include: [
                { model: User, as: 'sender' },
                { model: Candidature, as: 'candidature' }
            ]
        });
        res.json(messages);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const deleteMessage = async (req, res) => {
    try {
        const message = await Message.findByPk(req.params.id);
        if (!message) return res.status(404).json({ error: 'Message not found' });

        await message.destroy();
        res.json({ message: 'Message deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// DASHBOARD STATS
export const getDashboardStats = async (req, res) => {
    try {
        const stats = {
            totalUsers: await User.count(),
            totalJobs: await Job.count(),
            totalCompanies: await Company.count(),
            totalCandidatures: await Candidature.count(),
            totalCategories: await Category.count(),
            totalMessages: await Message.count()
        };
        res.json(stats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
