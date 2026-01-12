// server.js
import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import sequelize from './config/db.js';
import path from 'path';
import fs from 'fs';
import authRoutes from './routes/auth/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import adminRoutes from './routes/admin/adminRoutes.js';
import userRoutes from './routes/userRoute.js';
import companyRoutes from './routes/companyRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import candidatureRoutes from './routes/candidatureRoutes.js';
import messageRoutes from './routes/messageRoute.js';
import { Server as SocketServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { User } from './models/associations.js';
import {
    loadCandidatureWithContext,
    userCanAccessCandidature,
    formatMessage,
    createMessageRecord
} from './controllers/messageController.js';

import './models/associations.js';

const app = express();
const server = http.createServer(app);
const io = new SocketServer(server, {
    cors: {
        origin: 'http://localhost:4200',
        credentials: true
    }
});
const jwtSecret = process.env.JWT_SECRET || 'secretKey';

app.set('io', io);

// Configuration CORS
app.use(cors({
    origin: 'http://localhost:4200',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

app.use(express.json());

const uploadsRoot = path.resolve('uploads');
fs.mkdirSync(uploadsRoot, { recursive: true });
app.use('/uploads', express.static(uploadsRoot));

app.use('/api/auth', authRoutes);
if (process.env.NODE_ENV !== 'production') {
    const describeRoutes = (prefix, router) => {
        if (!router?.stack) return;
        router.stack
            .filter((layer) => layer.route)
            .forEach((layer) => {
                const methods = Object.keys(layer.route.methods)
                    .map((method) => method.toUpperCase())
                    .join(', ');
                console.log(`➡️  ${methods} ${prefix}${layer.route.path}`);
            });
    };
    describeRoutes('/api/category', categoryRoutes);
    describeRoutes('/api/candidatures', candidatureRoutes);
    describeRoutes('/api/messages', messageRoutes);
}

app.use('/api/category', categoryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/candidatures', candidatureRoutes);
app.use('/api/messages', messageRoutes);

io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token ?? socket.handshake.query?.token;
        if (!token || typeof token !== 'string') {
            return next(new Error('Authentication token missing'));
        }
        const payload = jwt.verify(token, jwtSecret);
        const user = await User.findByPk(payload.id);
        if (!user) {
            return next(new Error('User not found'));
        }
        socket.data.user = user;
        next();
    } catch (err) {
        next(new Error('Invalid token'));
    }
});

io.on('connection', (socket) => {
    socket.on('candidature:join', async (payload, callback) => {
        try {
            const candidatureId = Number(payload?.candidatureId);
            if (!candidatureId) {
                callback?.({ error: 'Identifiant candidature invalide.' });
                return;
            }
            const candidature = await loadCandidatureWithContext(candidatureId);
            if (!candidature || !userCanAccessCandidature(socket.data.user, candidature)) {
                callback?.({ error: 'Accès refusé.' });
                return;
            }
            socket.join(`candidature:${candidatureId}`);
            callback?.({ success: true });
        } catch (error) {
            console.error('Socket join error:', error);
            callback?.({ error: 'Impossible de rejoindre la conversation.' });
        }
    });

    socket.on('candidature:leave', (payload) => {
        const candidatureId = Number(payload?.candidatureId);
        if (!candidatureId) {
            return;
        }
        socket.leave(`candidature:${candidatureId}`);
    });

    socket.on('message:send', async (payload, callback) => {
        try {
            const candidatureId = Number(payload?.candidatureId);
            const content = payload?.content;
            if (!candidatureId || !content || typeof content !== 'string' || !content.trim()) {
                callback?.({ error: 'Message invalide.' });
                return;
            }

            const candidature = await loadCandidatureWithContext(candidatureId);
            if (!candidature || !userCanAccessCandidature(socket.data.user, candidature)) {
                callback?.({ error: 'Accès refusé.' });
                return;
            }

            const message = await createMessageRecord(candidatureId, socket.data.user.id, content);
            const formatted = formatMessage(message);
            io.to(`candidature:${candidatureId}`).emit('message:received', formatted);
            callback?.({ success: true, message: formatted });
        } catch (error) {
            console.error('Socket message send error:', error);
            callback?.({ error: 'Impossible d\'envoyer le message.' });
        }
    });
});




const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ Connecté à MySQL');

        await sequelize.sync({ force: false });
        console.log('✅ Modèles synchronisés avec relations (tables recréées)');

        server.listen(3000, () => console.log('🚀 Serveur sur http://localhost:3000'));
    } catch (err) {
        console.error('❌ Erreur:', err);
        process.exit(1);
    }
};

startServer();
