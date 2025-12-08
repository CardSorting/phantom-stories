import React, { useState, useRef } from 'react';
import { Button } from './Button';

interface InputSectionProps {
  onSubmit: (input: { type: 'text' | 'audio'; data: string; mimeType?: string; file?: File }) => void;
  isLoading: boolean;
}

type Tab = 'text' | 'audio';

export const InputSection: React.FC<InputSectionProps> = ({ onSubmit, isLoading }) => {
  const [activeTab, setActiveTab] = useState<Tab>('text');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (activeTab === 'text') {
      if (text.trim().length > 50) {
        onSubmit({ type: 'text', data: text });
      }
    } else {
      if (file) {
        // Convert file to base64
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          // remove data url prefix (e.g. "data:audio/mp3;base64,")
          const base64Data = result.split(',')[1];
          // Pass both the Base64 (for Gemini) and the File (for IndexedDB storage)
          onSubmit({ 
            type: 'audio', 
            data: base64Data, 
            mimeType: file.type,
            file: file 
          });
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const isSubmitDisabled = activeTab === 'text' ? text.trim().length <= 50 : !file;

  return (
    <div className="max-w-2xl mx-auto w-full p-6">
      <div className="bg-white rounded-3xl shadow-xl p-8 border border-stone-100">
        
        {/* Tabs */}
        <div className="flex space-x-6 mb-6 border-b border-stone-100">
          <button
            type="button"
            onClick={() => setActiveTab('text')}
            className={`pb-3 text-lg font-serif font-semibold transition-colors ${
              activeTab === 'text' 
                ? 'text-indigo-600 border-b-2 border-indigo-600' 
                : 'text-stone-400 hover:text-stone-600'
            }`}
          >
            Text Essay
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audio')}
            className={`pb-3 text-lg font-serif font-semibold transition-colors ${
              activeTab === 'audio' 
                ? 'text-indigo-600 border-b-2 border-indigo-600' 
                : 'text-stone-400 hover:text-stone-600'
            }`}
          >
            Upload Audio
          </button>
        </div>

        <h2 className="text-3xl font-serif text-stone-800 mb-2">
          {activeTab === 'text' ? 'Write your story' : 'Listen to your story'}
        </h2>
        <p className="text-stone-500 mb-6">
          {activeTab === 'text' 
            ? "Paste your long-form essay below. We'll weave it into a Phantom Story."
            : "Upload an audio recording of your essay or thoughts. We'll listen and visualize it."}
        </p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {activeTab === 'text' ? (
            <textarea
              className="w-full h-64 p-4 rounded-xl bg-stone-50 border-2 border-stone-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all resize-none outline-none text-stone-700 placeholder-stone-400"
              placeholder="Once upon a time, in a land of data and algorithms..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={isLoading}
            />
          ) : (
            <div 
              className="w-full h-64 border-2 border-dashed border-stone-300 rounded-xl bg-stone-50 hover:bg-stone-100 transition-colors flex flex-col items-center justify-center cursor-pointer group"
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="audio/*"
                className="hidden" 
              />
              <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              </div>
              
              {file ? (
                <div className="text-center px-4">
                  <p className="font-semibold text-indigo-600 break-all">{file.name}</p>
                  <p className="text-sm text-stone-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  <p className="text-xs text-stone-400 mt-2">Click to change file</p>
                </div>
              ) : (
                <div className="text-center">
                  <p className="font-semibold text-stone-600">Click to upload audio</p>
                  <p className="text-sm text-stone-400 mt-1">MP3, WAV, AAC, etc.</p>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <Button 
              type="submit" 
              disabled={isSubmitDisabled} 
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
