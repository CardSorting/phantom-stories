
import { Story, StoryPage } from '../types';
import { getAudio } from './storageService';
// @ts-ignore
import * as Mp4Muxer from 'mp4-muxer';

// --- Configuration ---
const CANVAS_SIZE = 1080;
const FPS = 30;
const VIDEO_BITRATE = 6_000_000; // 6 Mbps
const AUDIO_BITRATE = 128_000;
const FONT_FACE = '"Crimson Pro", serif';
const CROSSFADE_DURATION = 0.8; // seconds

export type ProgressCallback = (percent: number) => void;

interface RenderContext {
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
  story: Story;
  images: HTMLImageElement[];
}

/**
 * Main entry point to render a story into an MP4 Blob.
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

  // 2. Prepare Audio Context & Buffer
  const audioCtx = new AudioContext();
  let audioBuffer: AudioBuffer;
  try {
    const arrayBuffer = await audioBlob.arrayBuffer();
    audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  } finally {
    await audioCtx.close();
  }

  // 3. Preload Images
  const images = await preloadImages(story.pages, signal, (pct) => onProgress(pct * 0.2)); // 0-20%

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
    const renderCtx: RenderContext = { ctx, story, images };

    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (signal.aborted) throw new Error("Aborted");
      if (videoEncoder.state !== 'configured') throw new Error("VideoEncoder closed unexpectedly");

      // Backpressure
      if (videoEncoder.encodeQueueSize > 5) {
        await new Promise(r => setTimeout(r, 10));
      }

      const timeInSeconds = frameIdx / FPS;
      const timestampMicro = timeInSeconds * 1_000_000;

      // Draw Frame
      drawFrame(renderCtx, timeInSeconds);

      // Encode
      const frame = new VideoFrame(canvas, { timestamp: timestampMicro });
      videoEncoder.encode(frame, { keyFrame: frameIdx % (FPS * 2) === 0 });
      frame.close();

      // Report Progress (20% -> 100%)
      if (frameIdx % 15 === 0) {
        onProgress(20 + (frameIdx / totalFrames) * 80);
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

// --- Helper Functions ---

async function preloadImages(pages: StoryPage[], signal: AbortSignal, onProgress: (pct: number) => void): Promise<HTMLImageElement[]> {
  const images: HTMLImageElement[] = [];
  let loaded = 0;
  
  for (const page of pages) {
    if (signal.aborted) throw new Error("Aborted");
    if (page.imageData) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = `data:image/png;base64,${page.imageData}`;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to load image"));
      });
      images.push(img);
    } else {
       // Placeholder if no image
       images.push(new Image()); 
    }
    loaded++;
    onProgress(loaded / pages.length * 100);
  }
  return images;
}

function processAudioTrack(audioEncoder: AudioEncoder, audioBuffer: AudioBuffer, signal: AbortSignal) {
  const samplesPerChunk = Math.floor(audioBuffer.sampleRate / 10); // 100ms chunks
  const totalSamples = audioBuffer.length;
  
  for (let offset = 0; offset < totalSamples; offset += samplesPerChunk) {
    if (signal.aborted) return;
    if (audioEncoder.state !== 'configured') return;

    const length = Math.min(samplesPerChunk, totalSamples - offset);
    const timestamp = (offset / audioBuffer.sampleRate) * 1_000_000;

    const planarData = new Float32Array(length * audioBuffer.numberOfChannels);
    
    for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
      const channelData = audioBuffer.getChannelData(ch);
      const segment = channelData.subarray(offset, offset + length);
      planarData.set(segment, ch * length);
    }

    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate: audioBuffer.sampleRate,
      numberOfFrames: length,
      numberOfChannels: audioBuffer.numberOfChannels,
      timestamp: timestamp,
      data: planarData
    });

    audioEncoder.encode(audioData);
    audioData.close();
  }
}

function drawFrame({ ctx, story, images }: RenderContext, timeInSeconds: number) {
  // Find active page
  let activePageIndex = 0;
  for (let i = 0; i < story.pages.length; i++) {
    if ((story.pages[i].startTime || 0) <= timeInSeconds + 0.1) {
      activePageIndex = i;
    } else {
      break;
    }
  }

  const currentPage = story.pages[activePageIndex];
  const nextPageIndex = activePageIndex + 1 < story.pages.length ? activePageIndex + 1 : -1;
  const nextPage = nextPageIndex !== -1 ? story.pages[nextPageIndex] : null;

  // Crossfade Logic
  let alpha = 1;
  let imageToDraw = images[activePageIndex];
  let nextImageToDraw = nextPage ? images[nextPageIndex] : null;

  if (nextPage && nextPage.startTime !== undefined) {
      const timeUntilNext = nextPage.startTime - timeInSeconds;
      if (timeUntilNext < CROSSFADE_DURATION && timeUntilNext > 0) {
        alpha = 1 - (timeUntilNext / CROSSFADE_DURATION);
      } else {
        nextImageToDraw = null; 
      }
  } else {
    nextImageToDraw = null;
  }

  // Draw Background
  ctx.fillStyle = '#fafaf9'; // stone-50
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Helper to draw image cover
  const drawImg = (img: HTMLImageElement, opacity: number) => {
    if (!img.width) return;
    ctx.globalAlpha = opacity;
    const scale = Math.max(CANVAS_SIZE / img.width, CANVAS_SIZE / img.height);
    const x = (CANVAS_SIZE / 2) - (img.width / 2) * scale;
    const y = (CANVAS_SIZE / 2) - (img.height / 2) * scale;
    ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
  };

  if (imageToDraw) drawImg(imageToDraw, 1);
  if (nextImageToDraw && alpha > 0) drawImg(nextImageToDraw, alpha);
  ctx.globalAlpha = 1;

  // Darken bottom for text legibility
  const gradient = ctx.createLinearGradient(0, CANVAS_SIZE * 0.6, 0, CANVAS_SIZE);
  gradient.addColorStop(0, 'transparent');
  gradient.addColorStop(0.8, 'rgba(0,0,0,0.8)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, CANVAS_SIZE * 0.5, CANVAS_SIZE, CANVAS_SIZE * 0.5);

  // Draw Text (Title & Narration)
  const textPage = (nextImageToDraw && alpha > 0.5) ? nextPage : currentPage;
  
  if (textPage) {
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      
      // Slide Title
      if (textPage.slideTitle) {
        ctx.font = `italic 40px ${FONT_FACE}`;
        ctx.fillStyle = '#fbbf24'; // amber-400
        ctx.fillText(textPage.slideTitle, CANVAS_SIZE / 2, CANVAS_SIZE - 250);
      }

      // Narration
      ctx.font = `50px ${FONT_FACE}`;
      ctx.fillStyle = 'white';
      drawWrappedText(ctx, textPage.narration, CANVAS_SIZE / 2, CANVAS_SIZE - 220, CANVAS_SIZE - 100, 60);
  }
}

function drawWrappedText(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(' ');
  let line = '';

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;
    if (testWidth > maxWidth && n > 0) {
      ctx.fillText(line, x, y);
      line = words[n] + ' ';
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, y);
}
