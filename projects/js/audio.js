/* ==========================================
   AUDIO.JS - Procedural Sound Effects via Web Audio API with Feedback Delay
   ========================================== */

import { isSoundEnabled } from './state.js';

let audioCtx = null;
let delayNode = null;
let feedbackGain = null;

// Initialize Web Audio Context and reusable effects nodes
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    // Create feedback delay effect nodes for cosmic echo
    delayNode = audioCtx.createDelay();
    delayNode.delayTime.value = 0.16; // 160ms echo delay
    
    feedbackGain = audioCtx.createGain();
    feedbackGain.gain.value = 0.35; // 35% echo volume feedback
    
    // Connect feedback loop: delay -> feedback -> delay
    delayNode.connect(feedbackGain);
    feedbackGain.connect(delayNode);
    
    // Connect delay wet output to destination
    delayNode.connect(audioCtx.destination);
  }
  
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  
  return { ctx: audioCtx, delay: delayNode };
}

// 1. Quick bubble click sound
export function playClickSound() {
  if (!isSoundEnabled()) return;
  
  try {
    const { ctx } = initAudio();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc.type = 'sine';
    
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.05);
    
    gainNode.gain.setValueAtTime(0.1, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    
    osc.start(now);
    osc.stop(now + 0.06);
  } catch (e) {
    console.warn("Audio play blocked or failed:", e);
  }
}

// 2. Chime/Arpeggio for task completion (routed through cosmic echo!)
export function playCompleteSound() {
  if (!isSoundEnabled()) return;
  
  try {
    const { ctx, delay } = initAudio();
    const now = ctx.currentTime;
    
    // C-major chord arpeggio
    // Notes: C5 (523.25 Hz), E5 (659.25 Hz), G5 (783.99 Hz), C6 (1046.50 Hz)
    const notes = [523.25, 659.25, 783.99, 1046.50];
    const delays = [0, 0.05, 0.10, 0.15];
    const duration = 0.35;
    
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      // Connect to dry output AND to delay effect!
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      gainNode.connect(delay); // routes to echo
      
      osc.type = 'triangle'; // chimey wave
      osc.frequency.setValueAtTime(freq, now + delays[index]);
      
      // Volume envelope
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.08, now + delays[index] + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + delays[index] + duration);
      
      osc.start(now + delays[index]);
      osc.stop(now + delays[index] + duration + 0.05);
    });
  } catch (e) {
    console.warn("Audio play blocked or failed:", e);
  }
}

// 3. Triumphant arpeggio for Level Up (routed through echo!)
export function playLevelUpSound() {
  if (!isSoundEnabled()) return;
  
  try {
    const { ctx, delay } = initAudio();
    const now = ctx.currentTime;
    
    // Rising scale
    const notes = [
      261.63, // C4
      329.63, // E4
      392.00, // G4
      523.25, // C5
      659.25, // E5
      783.99, // G5
      1046.50, // C6
      1318.51, // E6
      1567.98, // G6
      2093.00  // C7
    ];
    
    const delayStep = 0.045;
    const duration = 0.45;
    
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      gainNode.connect(delay); // route through delay echo
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + index * delayStep);
      
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.06, now + index * delayStep + 0.01);
      
      const noteDuration = index === notes.length - 1 ? 0.8 : duration;
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + index * delayStep + noteDuration);
      
      osc.start(now + index * delayStep);
      osc.stop(now + index * delayStep + noteDuration + 0.1);
    });
  } catch (e) {
    console.warn("Audio play blocked or failed:", e);
  }
}

// Global click event to unlock audio contexts on browsers
window.addEventListener('click', () => {
  try {
    initAudio();
  } catch (e) {}
}, { once: false });
