import React from 'react';
import { Button } from './Button';
import { openApiKeySelection } from '../services/geminiService';

interface ApiSelectionModalProps {
  onSuccess: () => void;
}

export const ApiSelectionModal: React.FC<ApiSelectionModalProps> = ({ onSuccess }) => {
  const handleConnect = async () => {
    await openApiKeySelection();
    // In a real scenario, we might want to poll or wait, but the instructions say
    // "assume the key selection was successful... Do not add delay".
    // However, it's safer to give the UI a moment to update or let the user click "Done".
    // Since we can't detect when the dialog closes, we will rely on the user clicking "I have connected"
    // or just assume success if we want to be aggressive. 
    // Best UX: Trigger the open, then ask user to confirm they are done.
    
    // BUT the prompt says: "Assume the key selection was successful after triggering openSelectKey() ... Do not add delay".
    // This is tricky because `openSelectKey` returns a promise but doesn't necessarily wait for selection.
    // We will call onSuccess immediately as per strict instruction to avoid race condition mitigations that might be anti-patterns.
    onSuccess(); 
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl text-center">
        <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
           <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11.536 11 9 8.536 6 5.536a2 2 0 00-1.828 0L2 4.293 4.293 2a2 2 0 000 1.828l3.536 3.536 3.536 2.536 2.536 3.536 6.464-6.464A6 6 0 0115 7z" />
           </svg>
        </div>
        <h2 className="text-2xl font-serif font-bold text-stone-800 mb-3">Connect Google Cloud</h2>
        <p className="text-stone-600 mb-6 leading-relaxed">
          To use the high-quality <strong>Gemini 3 Pro Image</strong> model ("Nano Banana Pro"), you must connect a paid Google Cloud Project.
        </p>
        
        <div className="flex flex-col gap-3">
          <Button onClick={handleConnect} className="w-full">
            Select API Key
          </Button>
          
          <p className="text-xs text-stone-400 mt-2">
            Read more about <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-indigo-500 underline hover:text-indigo-600">billing and API keys</a>.
          </p>
        </div>
      </div>
    </div>
  );
};
