
import React, { useEffect, useRef, useState } from 'react';
import { Story } from '../types';
import { Button } from './Button';
import { renderStoryToVideo } from '../services/videoExportService';

interface VideoExportModalProps {
  story: Story;
  onClose: () => void;
}

type ExportState = 'idle' | 'preparing' | 'encoding' | 'done' | 'error';

export const VideoExportModal: React.FC<VideoExportModalProps> = ({ story, onClose }) => {
  const [exportState, setExportState] = useState<ExportState>('idle');
  const [progress, setProgress] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, []);

  const startExport = async () => {
    if (exportState === 'done' && recordedUrl) {
      downloadVideo(recordedUrl);
      return;
    }

    setExportState('preparing');
    setProgress(0);
    setErrorMsg(null);
    abortControllerRef.current = new AbortController();

    try {
      const blob = await renderStoryToVideo(
        story, 
        abortControllerRef.current.signal,
        (percent) => {
          setProgress(percent);
          if (percent > 20) setExportState('encoding');
        }
      );

      const url = URL.createObjectURL(blob);
      setRecordedUrl(url);
      setExportState('done');
      setProgress(100);

    } catch (err: any) {
      if (abortControllerRef.current?.signal.aborted) {
        console.log("Export aborted");
      } else {
        console.error("Export failed", err);
        setErrorMsg(err.message || "An unknown error occurred.");
        setExportState('error');
      }
    }
  };

  const downloadVideo = (url: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${story.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_story.mp4`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl relative">
        
        {exportState !== 'idle' && (
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 text-stone-400 hover:text-stone-600 p-2"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        <div className="text-center">
          <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
            {exportState === 'done' ? (
              <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : exportState === 'error' ? (
              <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-10 h-10 text-indigo-600 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            )}
          </div>

          <h3 className="text-2xl font-serif font-bold text-stone-800 mb-2">
            {exportState === 'idle' && "Export to Video"}
            {exportState === 'preparing' && "Loading Assets..."}
            {exportState === 'encoding' && "Rendering Video..."}
            {exportState === 'done' && "Ready to Download!"}
            {exportState === 'error' && "Export Failed"}
          </h3>

          <p className="text-stone-500 mb-8">
            {exportState === 'idle' && "Create a high-quality 1080p MP4 video of your story for Instagram, TikTok, or YouTube."}
            {(exportState === 'preparing' || exportState === 'encoding') && "Please keep this tab open. We are rendering your video offline for maximum quality."}
            {exportState === 'done' && "Your video has been rendered successfully."}
            {exportState === 'error' && (errorMsg || "Something went wrong.")}
          </p>

          {(exportState === 'preparing' || exportState === 'encoding') && (
            <div className="w-full bg-stone-100 rounded-full h-3 mb-2 overflow-hidden">
              <div 
                className="bg-indigo-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          )}

          <div className="flex justify-center gap-3">
            {exportState === 'idle' && (
              <>
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button onClick={startExport}>Start Rendering</Button>
              </>
            )}

            {exportState === 'done' && (
              <>
                <Button variant="secondary" onClick={onClose}>Close</Button>
                <Button onClick={() => recordedUrl && downloadVideo(recordedUrl)}>
                  Download Again
                </Button>
              </>
            )}
             
             {exportState === 'error' && (
               <Button onClick={startExport}>Try Again</Button>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};
