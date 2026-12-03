import express from 'express';
import protectedRoute from '../middleware/protectedRoute.js';
import {
  checkGameExists,
  createChallenge,
  createNewGame,
  getPlayersForGame,
  playedMove,
} from '../controllers/game.controllers.js';

const router = express.Router();

router.use(protectedRoute);

router.post('/new', createNewGame);
router.get('/players/:id', getPlayersForGame);
router.post('/challenge/:id', createChallenge);
router.get('/:id', checkGameExists);
router.post('/:id/move', playedMove);

export default router;
