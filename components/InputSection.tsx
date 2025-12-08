import React, { useState } from 'react';
import { Button } from './Button';

interface InputSectionProps {
  onSubmit: (text: string) => void;
  isLoading: boolean;
}

export const InputSection: React.FC<InputSectionProps> = ({ onSubmit, isLoading }) => {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length > 50) {
      onSubmit(text);
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full p-6">
      <div className="bg-white rounded-3xl shadow-xl p-8 border border-stone-100">
        <h2 className="text-3xl font-serif text-stone-800 mb-2">Write your story</h2>
        <p className="text-stone-500 mb-6">Paste your long-form essay below. We'll use Gemini Pro to structure it and Nano Banana Pro to illustrate it.</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            className="w-full h-64 p-4 rounded-xl bg-stone-50 border-2 border-stone-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all resize-none outline-none text-stone-700 placeholder-stone-400"
            placeholder="Once upon a time, in a land of data and algorithms..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={isLoading}
          />
          <div className="flex justify-end">
            <Button 
              type="submit" 
              disabled={text.trim().length <= 50} 
              isLoading={isLoading}
            >
              Weave Story
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
