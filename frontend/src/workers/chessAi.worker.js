import { chooseBestAiMove } from '../utils/chessAi';

self.onmessage = (event) => {
  const { requestId, state, level } = event.data || {};
  try {
    const result = chooseBestAiMove(state, level);
    self.postMessage({ requestId, result });
  } catch (error) {
    self.postMessage({ requestId, error: error?.message || 'Engine error' });
  }
};
