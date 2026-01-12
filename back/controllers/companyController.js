import Company from '../models/Company.js';
import Job from '../models/Jobs.js';
import sequelize from '../config/db.js';

export const addCompany = async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name || !description) {
            return res.status(400).json({ error: 'Name and description are required' });
        }

        const existingCompany = await Company.findOne({ where: { name } });

        if (existingCompany) {
            return res.status(409).json({ error: 'Company already exists' });
        }


        const company = await Company.create({ name, description });

        if (req.user) {
            req.user.company_id = company.id;
            await req.user.save();
        }

        res.status(201).json({
            message: 'Company created successfully',
            company,
            user: req.user ? {
                id: req.user.id,
                firstname: req.user.firstname,
                lastname: req.user.lastname,
                email: req.user.email,
                role: req.user.role,
                company_id: req.user.company_id
            } : undefined
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create company' });
    }
};

export const getAllCompany = async (_req, res) => {
    try {    
        console.log('Fetching companies with job counts');
        const companies = await Company.findAll({
            attributes: [
                'id',
                'name',
                'description',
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
            group: ['Company.id', 'Company.name'],
            order: [['name', 'ASC']]
        });
        console.log("DBG");
        const payload = companies.map(company => {
            const plain = company.get({ plain: true });
            return {
                ...plain,
                jobCount: Number(plain.jobCount ?? 0)
            };
        });
        console.log(payload)
        res.json(payload);
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Failed to fetch companies' });
    }
};

export const getCompanyById = async (req, res) => {
    try {
        const { id } = req.params;
        const company = await Company.findByPk(id);
         if (!company) return res.status(404).json('comapny not found');
         res.json(company);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch companies by id' });
    }
};

export const updateCompany = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        const company = await Company.findByPk(req.params.id);
        if (!company) return res.status(404).json({ error: 'company not found' });

        company.name = name ?? company.name
        company.description = description ?? company.description

        

        await company.update(req.body);
        res.json({ 
            message: 'company updated successfully',
            company: {
                id: company.id,
                name: company.name,
                description: company.description,
            } });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }

};

export const deleteCompany = async (req, res) => {
    
    try {
        const company = await Company.findByPk(req.params.id);
        if (!company) return res.status(404).json({ error: 'company not found' });
        
        await company.destroy();
        res.json({ message: 'Company deleted successfully'});
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}
