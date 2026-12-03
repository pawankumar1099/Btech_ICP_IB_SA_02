import { useCallback, useEffect, useRef, useState } from 'react';
import { chooseBestAiMove } from '@/utils/chessAi';

export function useChessAi() {
  const workerRef = useRef(null);
  const pendingRef = useRef(new Map());
  const reqCounterRef = useRef(0);
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    if (typeof Worker !== 'undefined') {
      const pendingMap = pendingRef.current;
      const worker = new Worker(new URL('../workers/chessAi.worker.js', import.meta.url), {
        type: 'module',
      });

      worker.onmessage = (event) => {
        const { requestId, result, error } = event.data || {};
        const resolver = pendingMap.get(requestId);
        if (resolver) {
          pendingMap.delete(requestId);
          setThinking(pendingMap.size > 0);
          if (error) resolver.reject(new Error(error));
          else resolver.resolve(result);
        }
      };

      workerRef.current = worker;
      return () => {
        pendingMap.forEach((p) => p.reject(new Error('Cancelled')));
        pendingMap.clear();
        worker.terminate();
        workerRef.current = null;
      };
    }
    return undefined;
  }, []);

  const cancelAll = useCallback(() => {
    pendingRef.current.forEach((p) => p.reject(new Error('Cancelled')));
    pendingRef.current.clear();
    setThinking(false);
  }, []);

  const computeMove = useCallback((state, level = 3) => {
    const requestId = ++reqCounterRef.current;
    setThinking(true);

    if (!workerRef.current) {
      return new Promise((resolve) => {
        setTimeout(() => {
          const result = chooseBestAiMove(state, level);
          setThinking(false);
          resolve(result);
        }, 120);
      });
    }

    return new Promise((resolve, reject) => {
      pendingRef.current.set(requestId, { resolve, reject });
      workerRef.current.postMessage({ requestId, state, level });
    });
  }, []);

  return { thinking, computeMove, cancelAll };
}
