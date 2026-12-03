// Read-aloud with the browser's built-in voice. Works offline on iPhone.

let voice = null;
let unlocked = false;

function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = window.speechSynthesis.getVoices();
  const en = voices.filter((v) => /^en[-_]/i.test(v.lang));
  const prefer = ['Samantha', 'Karen', 'Moira', 'Tessa', 'Google US English'];
  voice = prefer.map((n) => en.find((v) => v.name.includes(n))).find(Boolean) || en.find((v) => v.localService) || en[0] || null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

/** iOS needs the first utterance to come from a tap. Call this from a tap handler. */
export function unlockSpeech() {
  if (unlocked || !('speechSynthesis' in window)) return;
  unlocked = true;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  window.speechSynthesis.speak(u);
}

export function speak(text, { rate = 0.95, pitch = 1.15 } = {}) {
  if (!('speechSynthesis' in window) || !text) return;
  const s = window.speechSynthesis;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  if (voice) u.voice = voice;
  u.rate = rate;
  u.pitch = pitch;
  s.speak(u);
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

export const CHEERS = ['Awesome!', 'You did it!', 'Super!', 'Great job!', 'Boing boing! Yes!', 'Wow, you are smart!', 'Hot dog! You got it!'];
export const OOPS = ['Oops, try again!', 'So close! Try again!', 'Almost! Try another one!'];
