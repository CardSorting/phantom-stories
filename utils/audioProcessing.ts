// @ts-ignore
import * as Mp4Muxer from 'mp4-muxer';

// WebCodecs Type Declarations
declare class AudioEncoder {
  constructor(init: { output: (chunk: any, meta: any) => void; error: (e: any) => void });
  state: "configured" | "closed" | "unconfigured";
  configure(config: any): void;
  encode(data: any): void;
  flush(): Promise<void>;
  close(): void;
}

declare class AudioData {
  constructor(init: {
    format: string;
    sampleRate: number;
    numberOfFrames: number;
    numberOfChannels: number;
    timestamp: number;
    data: Float32Array;
  });
  close(): void;
}

/**
 * Decodes a Blob into an AudioBuffer.
 */
export const decodeAudioBlob = async (audioBlob: Blob): Promise<AudioBuffer> => {
  const audioCtx = new AudioContext();
  try {
    const arrayBuffer = await audioBlob.arrayBuffer();
    return await audioCtx.decodeAudioData(arrayBuffer);
  } finally {
    await audioCtx.close();
  }
};

/**
 * Processes the audio buffer and encodes it into the muxer.
 * Chunks data into appropriate sizes for the AudioEncoder.
 */
export const processAudioTrack = (
  audioEncoder: AudioEncoder, 
  audioBuffer: AudioBuffer, 
  signal: AbortSignal
) => {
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
};