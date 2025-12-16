
import React, { useState, useEffect } from 'react';
import { Story } from '../types';
import { Button } from './Button';
import { exportStoryToZip } from '../services/bookExportService';

interface BookExportModalProps {
  story: Story;
  onClose: () => void;
}

export const BookExportModal: React.FC<BookExportModalProps> = ({ story, onClose }) => {
  const [status, setStatus] = useState<'idle' | 'processing' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
        if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const handleStart = async () => {
    setStatus('processing');
    setProgress(0);
    try {
        const zipBlob = await exportStoryToZip(story, (p) => setProgress(p));
        const url = URL.createObjectURL(zipBlob);
        setDownloadUrl(url);
        setStatus('done');
    } catch (e) {
        console.error(e);
        setStatus('error');
    }
  };

  const handleDownload = () => {
      if (downloadUrl) {
          const a = document.createElement('a');
          a.href = downloadUrl;
          a.download = `${story.title.replace(/[^a-z0-9]/gi, '_')}_bundle.zip`;
          a.click();
      }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl relative">
        <button 
            onClick={onClose} 
            className="absolute top-4 right-4 text-stone-400 hover:text-stone-600 p-2"
        >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>

        <div className="text-center">
            <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
                {status === 'processing' ? (
                   <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                ) : status === 'done' ? (
                    <svg className="w-10 h-10 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                ) : (
                    <svg className="w-10 h-10 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                )}
            </div>

            <h3 className="text-2xl font-serif font-bold text-stone-800 mb-2">
                {status === 'idle' && "Download Storybook"}
                {status === 'processing' && "Binding Book..."}
                {status === 'done' && "Ready to Read"}
                {status === 'error' && "Export Failed"}
            </h3>

            <p className="text-stone-500 mb-6">
                {status === 'idle' && "Generate a printable PDF book (3:4) and a folder of social media slides."}
                {status === 'processing' && "We are compiling your PDF and formatting your slides. This may take a minute."}
                {status === 'done' && "Your storybook package is ready for download."}
            </p>

            {status === 'processing' && (
                <div className="w-full bg-stone-100 rounded-full h-3 mb-6 overflow-hidden">
                    <div 
                        className="bg-amber-500 h-3 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    ></div>
                </div>
            )}

            <div className="flex justify-center gap-3">
                {status === 'idle' && (
                    <Button onClick={handleStart} className="bg-amber-600 hover:bg-amber-700 shadow-amber-200">
                        Compile & Download
                    </Button>
                )}
                {status === 'done' && (
                    <Button onClick={handleDownload} className="bg-green-600 hover:bg-green-700 shadow-green-200">
                        Download ZIP
                    </Button>
                )}
                {status === 'error' && (
                    <Button onClick={handleStart}>Try Again</Button>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};
