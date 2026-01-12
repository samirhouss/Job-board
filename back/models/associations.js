// models/associations.js
import User from './User.js';
import Company from './Company.js';
import Category from './Category.js';
import Job from './Jobs.js';
import Candidature from './Candidature.js';
import Message from './Message.js';

// Relations pour Company-User (recruteurs)
// users.company_id > companies.id
Company.hasMany(User, {
    foreignKey: 'company_id',
    as: 'recruiters'
});
User.belongsTo(Company, {
    foreignKey: 'company_id',
    as: 'company'
});

// Relations pour Jobs
// jobs.company_id > companies.id
Company.hasMany(Job, {
    foreignKey: 'company_id',
    as: 'jobs'
});
Job.belongsTo(Company, {
    foreignKey: 'company_id',
    as: 'company'
});

// jobs.category_id > categories.id
Category.hasMany(Job, {
    foreignKey: 'category_id',
    as: 'jobs'
});
Job.belongsTo(Category, {
    foreignKey: 'category_id',
    as: 'category'
});

// Relations pour Candidatures
// candidatures.job_id > jobs.id
Job.hasMany(Candidature, {
    foreignKey: 'job_id',
    as: 'candidatures'
});
Candidature.belongsTo(Job, {
    foreignKey: 'job_id',
    as: 'job'
});

// candidatures.user_id > users.id
User.hasMany(Candidature, {
    foreignKey: 'user_id',
    as: 'candidatures'
});
Candidature.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

// Relations pour Messages
// messages.candidature_id > candidatures.id
Candidature.hasMany(Message, {
    foreignKey: 'candidature_id',
    as: 'messages'
});
Message.belongsTo(Candidature, {
    foreignKey: 'candidature_id',
    as: 'candidature'
});

// messages.sender_id > users.id
User.hasMany(Message, {
    foreignKey: 'sender_id',
    as: 'sentMessages'
});
Message.belongsTo(User, {
    foreignKey: 'sender_id',
    as: 'sender'
});

export { User, Company, Category, Job, Candidature, Message };
