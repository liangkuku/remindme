/**
 * Generate a simple notification sound (WAV format)
 * Creates a pleasant chime/bell sound
 */
import { writeFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const soundsDir = join(__dirname, '../public/sounds');

// Generate a WAV file with a pleasant notification chime
function generateNotificationSound() {
  const sampleRate = 44100;
  const duration = 0.8; // seconds
  const numSamples = Math.floor(sampleRate * duration);
  const numChannels = 1;
  const bitsPerSample = 16;
  
  // Create audio data - a pleasant two-tone chime
  const audioData = new Int16Array(numSamples);
  
  // Frequencies for a pleasant chime (C5 and E5)
  const freq1 = 523.25; // C5
  const freq2 = 659.25; // E5
  const freq3 = 783.99; // G5
  
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    
    // Envelope: quick attack, sustained, smooth decay
    let envelope;
    if (t < 0.02) {
      // Attack
      envelope = t / 0.02;
    } else if (t < 0.3) {
      // Sustain with slight decay
      envelope = 1.0 - (t - 0.02) * 0.3;
    } else {
      // Decay
      envelope = Math.max(0, 0.7 * Math.exp(-3 * (t - 0.3)));
    }
    
    // Mix of three sine waves for a rich chime sound
    let sample = 0;
    sample += 0.5 * Math.sin(2 * Math.PI * freq1 * t);
    sample += 0.35 * Math.sin(2 * Math.PI * freq2 * t);
    sample += 0.15 * Math.sin(2 * Math.PI * freq3 * t);
    
    // Add slight harmonics for warmth
    sample += 0.1 * Math.sin(2 * Math.PI * freq1 * 2 * t) * Math.exp(-5 * t);
    
    // Apply envelope and scale to 16-bit
    audioData[i] = Math.floor(sample * envelope * 0.7 * 32767);
  }
  
  // Create WAV file buffer
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const bufferSize = 44 + dataSize; // Header + data
  const buffer = Buffer.alloc(bufferSize);
  
  let offset = 0;
  
  // RIFF header
  buffer.write('RIFF', offset); offset += 4;
  buffer.writeUInt32LE(bufferSize - 8, offset); offset += 4;
  buffer.write('WAVE', offset); offset += 4;
  
  // fmt subchunk
  buffer.write('fmt ', offset); offset += 4;
  buffer.writeUInt32LE(16, offset); offset += 4; // Subchunk1Size (16 for PCM)
  buffer.writeUInt16LE(1, offset); offset += 2;  // AudioFormat (1 = PCM)
  buffer.writeUInt16LE(numChannels, offset); offset += 2;
  buffer.writeUInt32LE(sampleRate, offset); offset += 4;
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), offset); offset += 4; // ByteRate
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), offset); offset += 2; // BlockAlign
  buffer.writeUInt16LE(bitsPerSample, offset); offset += 2;
  
  // data subchunk
  buffer.write('data', offset); offset += 4;
  buffer.writeUInt32LE(dataSize, offset); offset += 4;
  
  // Write audio data
  for (let i = 0; i < numSamples; i++) {
    buffer.writeInt16LE(audioData[i], offset);
    offset += 2;
  }
  
  return buffer;
}

async function main() {
  const wavBuffer = generateNotificationSound();
  const outputPath = join(soundsDir, 'notification.wav');
  await writeFile(outputPath, wavBuffer);
  console.log(`Generated: notification.wav (${wavBuffer.length} bytes)`);
  console.log('Notification sound created successfully!');
}

main().catch(console.error);
