import { Story } from '../types';
import { getAudio } from './storageService';
// @ts-ignore
import * as Mp4Muxer from 'mp4-muxer';
import { decodeAudioBlob, processAudioTrack } from '../utils/audioProcessing';
import { drawFrame, CANVAS_SIZE } from '../utils/canvasRenderer';
import { ImageBufferService } from './imageBufferService';

// WebCodecs Type Declarations
declare class AudioEncoder {
  constructor(init: { output: (chunk: any, meta: any) => void; error: (e: any) => void });
  state: "configured" | "closed" | "unconfigured";
  encodeQueueSize: number;
  configure(config: { codec: string; numberOfChannels: number; sampleRate: number; bitrate: number }): void;
  encode(data: any): void;
  flush(): Promise<void>;
  close(): void;
}

const FPS = 30;
const VIDEO_BITRATE = 6_000_000; // 6 Mbps
const AUDIO_BITRATE = 128_000;

export type ProgressCallback = (percent: number) => void;

/**
 * Main entry point to render a story into an MP4 Blob.
 * Optimized for long stories using buffered image loading.
 */
export const renderStoryToVideo = async (
  story: Story, 
  signal: AbortSignal,
  onProgress: ProgressCallback
): Promise<Blob> => {

  // 1. Validation & Setup
  if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') {
    throw new Error("WebCodecs API not supported.");
  }

  await document.fonts.ready;

  if (!story.audioId) throw new Error("Audio ID missing.");
  const audioBlob = await getAudio(story.audioId);
  if (!audioBlob) throw new Error("Audio file not found.");

  onProgress(5);

  // 2. Decode Audio
  const audioBuffer = await decodeAudioBlob(audioBlob);
  
  // 3. Initialize Image Buffer
  const imageBuffer = new ImageBufferService(story);

  // 4. Setup Encoders & Muxer
  const muxer = new Mp4Muxer.Muxer({
    target: new Mp4Muxer.ArrayBufferTarget(),
    video: { codec: 'avc', width: CANVAS_SIZE, height: CANVAS_SIZE },
    audio: { codec: 'aac', numberOfChannels: audioBuffer.numberOfChannels, sampleRate: audioBuffer.sampleRate },
    fastStart: 'in-memory',
  });

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => console.error("VideoEncoder error", e)
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (e) => console.error("AudioEncoder error", e)
  });

  try {
    videoEncoder.configure({
      codec: 'avc1.4d002a', // Main Profile Level 4.2
      width: CANVAS_SIZE,
      height: CANVAS_SIZE,
      bitrate: VIDEO_BITRATE,
      framerate: FPS
    });

    audioEncoder.configure({
      codec: 'mp4a.40.2',
      numberOfChannels: audioBuffer.numberOfChannels,
      sampleRate: audioBuffer.sampleRate,
      bitrate: AUDIO_BITRATE
    });

    onProgress(10);

    // 5. Encode Audio Track
    if (signal.aborted) throw new Error("Aborted");
    processAudioTrack(audioEncoder, audioBuffer, signal);

    // 6. Render & Encode Video Track
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error("Could not create canvas context");

    const duration = audioBuffer.duration;
    const totalFrames = Math.ceil(duration * FPS);

    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (signal.aborted) throw new Error("Aborted");
      if (videoEncoder.state !== 'configured') throw new Error("VideoEncoder closed unexpectedly");

      // Backpressure
      if (videoEncoder.encodeQueueSize > 5) {
        await new Promise(r => setTimeout(r, 10));
      }

      const timeInSeconds = frameIdx / FPS;
      const timestampMicro = timeInSeconds * 1_000_000;

      // Identify active page to fetch images from buffer
      let activePageIndex = 0;
      for (let i = 0; i < story.pages.length; i++) {
        if ((story.pages[i].startTime || 0) <= timeInSeconds + 0.1) {
          activePageIndex = i;
        } else {
          break;
        }
      }

      // Fetch images from buffer (awaiting here allows the buffer to manage memory)
      const currentImage = await imageBuffer.getImage(activePageIndex);
      
      // Look ahead for crossfade
      let nextImage = null;
      if (activePageIndex + 1 < story.pages.length) {
         // Only fetch next image if we are close to transition (optimization)
         const nextStartTime = story.pages[activePageIndex + 1].startTime;
         if (nextStartTime && nextStartTime - timeInSeconds < 2.0) {
             nextImage = await imageBuffer.getImage(activePageIndex + 1);
         }
      }

      // Draw
      drawFrame({ ctx, story, timeInSeconds, currentImage, nextImage });

      // Encode
      const frame = new VideoFrame(canvas, { timestamp: timestampMicro });
      videoEncoder.encode(frame, { keyFrame: frameIdx % (FPS * 2) === 0 });
      frame.close();

      // Report Progress (10% -> 100%)
      if (frameIdx % 30 === 0) {
        onProgress(10 + (frameIdx / totalFrames) * 90);
      }
    }

    // 7. Flush & Finalize
    await audioEncoder.flush();
    await videoEncoder.flush();
    muxer.finalize();

    const buffer = muxer.target.buffer;
    return new Blob([buffer], { type: 'video/mp4' });

  } finally {
    // Cleanup
    if (videoEncoder.state !== 'closed') videoEncoder.close();
    if (audioEncoder.state !== 'closed') audioEncoder.close();
  }
};