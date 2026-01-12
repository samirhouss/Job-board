import { Candidature, Job, Message, User } from '../models/associations.js';

export const loadCandidatureWithContext = async (candidatureId) =>
  Candidature.findByPk(candidatureId, {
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

export const userCanAccessCandidature = (user, candidature) => {
  if (!user || !candidature) {
    return false;
  }
  if (user.role === 'CANDIDAT') {
    return candidature.user_id === user.id;
  }
  if (user.role === 'RECRUTEUR') {
    return candidature.job?.company_id === user.company_id;
  }
  return false;
};

export const formatMessage = (message) => ({
  id: message.id,
  content: message.content,
  candidature_id: message.candidature_id,
  sender_id: message.sender_id,
  sent_at: message.sent_at,
  sender: message.sender
    ? {
        id: message.sender.id,
        firstname: message.sender.firstname,
        lastname: message.sender.lastname,
        email: message.sender.email
      }
    : null
});

export const createMessageRecord = async (candidatureId, senderId, content) => {
  const message = await Message.create({
    candidature_id: candidatureId,
    sender_id: senderId,
    content: content.trim()
  });

  return Message.findByPk(message.id, {
    include: [{ model: User, as: 'sender', attributes: ['id', 'firstname', 'lastname', 'email'] }]
  });
};

export const listMessages = async (req, res) => {
  try {
    const { candidatureId } = req.params;
    const parsedId = Number(candidatureId);

    if (!parsedId) {
      return res.status(400).json({ error: 'Invalid candidature id.' });
    }

    const candidature = await loadCandidatureWithContext(parsedId);

    if (!candidature) {
      return res.status(404).json({ error: 'Candidature not found.' });
    }

    if (!userCanAccessCandidature(req.user, candidature)) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const messages = await Message.findAll({
      where: { candidature_id: parsedId },
      include: [{ model: User, as: 'sender', attributes: ['id', 'firstname', 'lastname', 'email'] }],
      order: [['sent_at', 'ASC']]
    });

    return res.json({
      candidature: {
        id: candidature.id,
        status: candidature.status,
        job: candidature.job
          ? {
              id: candidature.job.id,
              title: candidature.job.title,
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
      },
      messages: messages.map(formatMessage)
    });
  } catch (error) {
    console.error('Error while listing messages:', error);
    return res.status(500).json({ error: 'Unable to fetch messages.' });
  }
};

export const createMessage = async (req, res) => {
  try {
    const { candidatureId, content } = req.body ?? {};

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const parsedId = Number(candidatureId);
    if (!parsedId) {
      return res.status(400).json({ error: 'Invalid candidature id.' });
    }

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ error: 'Message content is required.' });
    }

    const candidature = await loadCandidatureWithContext(parsedId);

    if (!candidature) {
      return res.status(404).json({ error: 'Candidature not found.' });
    }

    if (!userCanAccessCandidature(req.user, candidature)) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const withSender = await createMessageRecord(parsedId, req.user.id, content);
    const io = req.app.get('io');
    if (io) {
      io.to(`candidature:${parsedId}`).emit('message:received', formatMessage(withSender));
    }

    return res.status(201).json({
      message: 'Message sent.',
      data: formatMessage(withSender)
    });
  } catch (error) {
    console.error('Error while creating message:', error);
    return res.status(500).json({ error: 'Unable to send message.' });
  }
};
