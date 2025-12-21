
import React, { useState, useRef } from 'react';
import { Button } from './Button';
import { StyleSelector } from './StyleSelector';
import { DEFAULT_STYLE_ID } from '../data/styles/registry';
import { fileToBase64 } from '../utils/fileUtils';

interface InputSectionProps {
  onSubmit: (input: { 
    type: 'text' | 'audio'; 
    data: string; 
    mimeType?: string; 
    file?: File; 
    styleIds?: string[];
    context?: string;
  }) => void;
  isLoading: boolean;
}

type Tab = 'text' | 'audio';

export const InputSection: React.FC<InputSectionProps> = ({ onSubmit, isLoading }) => {
  const [activeTab, setActiveTab] = useState<Tab>('text');
  const [text, setText] = useState('');
  const [context, setContext] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [selectedStyleIds, setSelectedStyleIds] = useState<string[]>([DEFAULT_STYLE_ID]);
  const [showContext, setShowContext] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (activeTab === 'text') {
      if (text.trim().length > 50) {
        onSubmit({ 
          type: 'text', 
          data: text, 
          styleIds: selectedStyleIds,
          context: context.trim() 
        });
      }
    } else {
      if (file) {
        try {
          const base64Data = await fileToBase64(file);
          onSubmit({ 
            type: 'audio', 
            data: base64Data, 
            mimeType: file.type,
            file: file,
            styleIds: selectedStyleIds,
            context: context.trim()
          });
        } catch (error) {
          console.error("Error processing file:", error);
        }
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type.startsWith('audio/')) {
        setFile(droppedFile);
      }
    }
  };

  const isSubmitDisabled = activeTab === 'text' ? text.trim().length <= 50 : !file;

  const contextLabel = activeTab === 'text' 
    ? "Add Character & Setting Context (Optional)" 
    : "Add Audio Context, Notes, or Transcript (Optional)";

  const contextPlaceholder = activeTab === 'text'
    ? "E.g., The main character is a young girl in a wheelchair living in a futuristic Nairobi. The tone is hopeful and vibrant."
    : "E.g., This recording discusses the history of coffee. Key scenes should include Ethiopian highlands and 17th century London coffee houses. (You can also paste a partial transcript here).";

  const contextHelpText = activeTab === 'text'
    ? "Use this to ensure diverse representation, specific cultural settings, or character details are included in the illustrations."
    : "Providing a brief summary, setting details, or transcript helps the AI visualize your audio more accurately.";

  return (
    <div className="max-w-3xl mx-auto w-full p-4 md:p-6">
      <div className="bg-white rounded-3xl shadow-xl p-6 md:p-8 border border-stone-100">
        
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
        
        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* Main Input Area */}
          <div>
            {activeTab === 'text' ? (
              <textarea
                className="w-full h-48 p-4 rounded-xl bg-stone-50 border-2 border-stone-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all resize-none outline-none text-stone-700 placeholder-stone-400"
                placeholder="Once upon a time, in a land of data and algorithms..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={isLoading}
              />
            ) : (
              <div 
                className={`w-full h-48 border-2 border-dashed rounded-xl transition-colors flex flex-col items-center justify-center cursor-pointer group ${
                  isDragging 
                    ? 'border-indigo-500 bg-indigo-50' 
                    : 'border-stone-300 bg-stone-50 hover:bg-stone-100'
                }`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept="audio/*"
                  className="hidden" 
                />
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-transform ${isDragging ? 'scale-110 bg-indigo-200' : 'bg-indigo-100 group-hover:scale-110'}`}>
                  <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                </div>
                
                {file ? (
                  <div className="text-center px-4">
                    <p className="font-semibold text-indigo-600 break-all">{file.name}</p>
                    <p className="text-sm text-stone-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    <p className="text-xs text-stone-400 mt-2">Click or drag to change file</p>
                  </div>
                ) : (
                  <div className="text-center pointer-events-none">
                    <p className={`font-semibold ${isDragging ? 'text-indigo-600' : 'text-stone-600'}`}>
                      {isDragging ? 'Drop audio here' : 'Click or drag to upload audio'}
                    </p>
                    <p className="text-sm text-stone-400 mt-1">MP3, WAV, AAC, etc.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Additional Context for Inclusion */}
          <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
             <button 
               type="button"
               onClick={() => setShowContext(!showContext)}
               className="flex items-center justify-between w-full text-left text-sm font-medium text-stone-600 hover:text-indigo-600 transition-colors"
             >
               <span className="flex items-center gap-2">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                 </svg>
                 {contextLabel}
               </span>
               <svg className={`w-4 h-4 transform transition-transform ${showContext ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
               </svg>
             </button>
             
             {showContext && (
               <div className="mt-3 animate-fade-in">
                 <textarea
                   className="w-full h-24 p-3 rounded-lg bg-white border border-stone-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 transition-all resize-none outline-none text-sm text-stone-700 placeholder-stone-400"
                   placeholder={contextPlaceholder}
                   value={context}
                   onChange={(e) => setContext(e.target.value)}
                 />
                 <p className="text-xs text-stone-500 mt-2">
                   {contextHelpText}
                 </p>
               </div>
             )}
          </div>

          {/* Style Selector */}
          <div className="pt-4 border-t border-stone-100">
            <StyleSelector 
              selectedStyleIds={selectedStyleIds} 
              onSelect={setSelectedStyleIds} 
            />
          </div>

          <div className="flex justify-end pt-4">
            <Button 
              type="submit" 
              disabled={isSubmitDisabled} 
              isLoading={isLoading}
              className="w-full md:w-auto"
            >
              Weave Story
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
