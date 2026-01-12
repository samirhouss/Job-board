import path from 'path';
import { Candidature, Job, User } from '../models/associations.js';

const buildFilePath = (filename) => (filename ? path.posix.join('candidatures', filename) : null);

const buildFileUrl = (req, storedPath) => {
  if (!storedPath) {
    return null;
  }
  const normalized = storedPath.replace(/\\/g, '/');
  return `${req.protocol}://${req.get('host')}/uploads/${normalized}`;
};

const formatCandidature = (candidature, req) => ({
  id: candidature.id,
  status: candidature.status,
  created_at: candidature.created_at ?? null,
  cv_path: candidature.cv_path,
  cv_url: buildFileUrl(req, candidature.cv_path),
  cover_letter_path: candidature.cover_letter_path,
  cover_letter_url: buildFileUrl(req, candidature.cover_letter_path),
  job: candidature.job
    ? {
        id: candidature.job.id,
        title: candidature.job.title,
        location: candidature.job.location,
        company: candidature.job.company
          ? {
              id: candidature.job.company.id,
              name: candidature.job.company.name
            }
          : null
      }
    : null,
  user: candidature.user
    ? {
        id: candidature.user.id,
        firstname: candidature.user.firstname,
        lastname: candidature.user.lastname,
        email: candidature.user.email
      }
    : null
});

export const createCandidature = async (req, res) => {
  try {
    const { jobId } = req.body;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const parsedJobId = Number(jobId);
    if (!parsedJobId) {
      return res.status(400).json({ error: 'jobId is required.' });
    }

    const existing = await Candidature.findOne({
      where: { job_id: parsedJobId, user_id: req.user.id }
    });

    if (existing) {
      return res.status(409).json({ error: 'You have already applied to this job.' });
    }

    const job = await Job.findByPk(parsedJobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found.' });
    }

    const cvFile = req.files?.cv?.[0];
    const coverLetterFile = req.files?.coverLetter?.[0];

    if (!cvFile || !coverLetterFile) {
      return res.status(400).json({ error: 'Both CV and cover letter files are required.' });
    }

    const candidature = await Candidature.create({
      job_id: parsedJobId,
      user_id: req.user.id,
      status: 'EN_ATTENTE',
      cv_path: buildFilePath(path.basename(cvFile.filename)),
      cover_letter_path: buildFilePath(path.basename(coverLetterFile.filename))
    });

    const withRelations = await Candidature.findByPk(candidature.id, {
      include: [
        {
          model: Job,
          as: 'job',
          include: [
            {
              association: 'company',
              attributes: ['id', 'name']
            }
          ]
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstname', 'lastname', 'email']
        }
      ]
    });

    return res.status(201).json({
      message: 'Candidature created successfully.',
      candidature: formatCandidature(withRelations, req)
    });
  } catch (error) {
    console.error('Error while creating candidature:', error);
    return res.status(500).json({ error: 'Unable to create candidature.' });
  }
};

export const listForRecruiter = async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'RECRUTEUR') {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    if (!req.user.company_id) {
      return res.status(400).json({ error: 'Recruiter is not attached to a company.' });
    }

    const candidatures = await Candidature.findAll({
      include: [
        {
          model: Job,
          as: 'job',
          where: { company_id: req.user.company_id },
          include: [
            {
              association: 'company',
              attributes: ['id', 'name']
            }
          ]
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstname', 'lastname', 'email']
        }
      ],
      order: [['id', 'DESC']]
    });

    return res.json({
      candidatures: candidatures.map((candidature) => formatCandidature(candidature, req))
    });
  } catch (error) {
    console.error('Error while listing candidatures:', error);
    return res.status(500).json({ error: 'Unable to list candidatures.' });
  }
};

export const listForCandidate = async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'CANDIDAT') {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const candidatures = await Candidature.findAll({
      where: { user_id: req.user.id },
      include: [
        {
          model: Job,
          as: 'job',
          include: [
            {
              association: 'company',
              attributes: ['id', 'name']
            }
          ]
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstname', 'lastname', 'email']
        }
      ],
      order: [['id', 'DESC']]
    });

    return res.json({
      candidatures: candidatures.map((candidature) => formatCandidature(candidature, req))
    });
  } catch (error) {
    console.error('Error while listing candidate candidatures:', error);
    return res.status(500).json({ error: 'Unable to list your candidatures.' });
  }
};

export const updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!req.user || req.user.role !== 'RECRUTEUR') {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    if (!req.user.company_id) {
      return res.status(400).json({ error: 'Recruiter is not attached to a company.' });
    }

    const allowedStatuses = ['EN_ATTENTE', 'INTERESSE', 'NON_INTERESSE'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const candidature = await Candidature.findByPk(id, {
      include: [
        {
          model: Job,
          as: 'job',
          include: [{ association: 'company', attributes: ['id', 'name'] }]
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstname', 'lastname', 'email']
        }
      ]
    });

    if (!candidature) {
      return res.status(404).json({ error: 'Candidature not found.' });
    }

    if (candidature.job.company_id !== req.user.company_id) {
      return res.status(403).json({ error: 'You cannot update this candidature.' });
    }

    candidature.status = status;
    await candidature.save();

    return res.json({
      message: 'Candidature status updated.',
      candidature: formatCandidature(candidature, req)
    });
  } catch (error) {
    console.error('Error while updating candidature status:', error);
    return res.status(500).json({ error: 'Unable to update candidature status.' });
  }
};
