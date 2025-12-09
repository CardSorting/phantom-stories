
import { useState, useEffect } from 'react';
import { AppState } from '../types';
import { checkApiKeySelection } from '../services/geminiService';
import { initDB } from '../services/storageService';

export const useAppInitialization = () => {
  const [initialAppState, setInitialAppState] = useState<AppState>(AppState.INPUT);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        await initDB(); // Initialize IndexedDB
        const hasKey = await checkApiKeySelection();
        if (!hasKey) {
          setInitialAppState(AppState.API_KEY_SELECT);
        } else {
          setInitialAppState(AppState.INPUT);
        }
      } catch (e) {
        console.error("Failed to initialize app", e);
        setInitialAppState(AppState.INPUT); 
      } finally {
        setIsInitialized(true);
      }
    };
    init();
  }, []);

  return { initialAppState, isInitialized };
};
