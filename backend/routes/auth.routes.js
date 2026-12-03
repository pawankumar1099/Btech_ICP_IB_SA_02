import express from 'express';
import protectedRoute from '../middleware/protectedRoute.js';
import { getMe, login, logout, signup } from '../controllers/auth.controllers.js';

const router = express.Router();

router.get('/me', protectedRoute, getMe);
router.post('/signup', signup);
router.post('/login', login);
router.delete('/logout', logout);

export default router;
