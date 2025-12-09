
import { useState, useRef, useEffect } from 'react';
import { Story } from '../types';
import { renderStoryToVideo } from '../services/videoExportService';

export type ExportState = 'idle' | 'preparing' | 'encoding' | 'done' | 'error';

export const useVideoExport = (story: Story) => {
  const [exportState, setExportState] = useState<ExportState>('idle');
  const [progress, setProgress] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [recordedUrl]);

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
          if (percent > 10) setExportState('encoding');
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

  const cancelExport = () => {
      if (abortControllerRef.current) {
          abortControllerRef.current.abort();
      }
      setExportState('idle');
  };

  const downloadVideo = (url: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${story.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_story.mp4`;
    a.click();
  };

  return {
    exportState,
    progress,
    recordedUrl,
    errorMsg,
    startExport,
    cancelExport,
    downloadVideo
  };
};
