// Simple text-to-speech service
class NavigationService {
  constructor() {
    this.synth = typeof window !== "undefined" ? window.speechSynthesis : null;

    this.speaking = false;
    this.currentUtterance = null;

    // Voice is available only after explicit user action
    this.voiceEnabled = false;
    this.voiceActivated = false;

    this.volume = 1;
    this.rate = 1;
    this.lastSpokenText = "";
  }

  // Must be called from a user interaction (button click)
  initVoice() {
    if (!this.synth) {
      console.error("Speech synthesis not supported");
      return false;
    }

    this.voiceActivated = true;
    this.voiceEnabled = true;

    // Force voices to load in some browsers
    this.synth.getVoices();

    return true;
  }

  getVoices() {
    if (!this.synth) return [];
    return this.synth.getVoices();
  }

  getPreferredVoice() {
    const voices = this.getVoices();

    return (
      voices.find(
        (voice) =>
          voice.lang?.startsWith("en") &&
          (voice.name.includes("Google") || voice.name.includes("Microsoft")),
      ) ||
      voices.find((voice) => voice.lang?.startsWith("en")) ||
      null
    );
  }

  // Speak a navigation instruction
  speakInstruction(instruction, priority = "normal", options = {}) {
    if (!instruction) return;

    const { force = false, dedupe = true } = options;

    if (!this.voiceActivated || !this.voiceEnabled || !this.initCheck()) return;

    // prevent repeating same spoken text unless forced
    if (dedupe && !force && instruction === this.lastSpokenText) {
      return;
    }

    // Stop current speech if priority is high
    if (priority === "high" && this.speaking) {
      this.stopSpeaking();
    }

    // Don't interrupt normal speech
    if (this.speaking && priority === "normal" && !force) return;

    const utterance = new SpeechSynthesisUtterance(instruction);

    utterance.volume = this.volume;
    utterance.rate = this.rate;
    utterance.pitch = 1;
    utterance.lang = "en-US";

    const preferredVoice = this.getPreferredVoice();
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onstart = () => {
      this.speaking = true;
      this.lastSpokenText = instruction;
    };

    utterance.onend = () => {
      this.speaking = false;
      this.currentUtterance = null;
    };

    utterance.onerror = () => {
      this.speaking = false;
      this.currentUtterance = null;
    };

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
  }

  initCheck() {
    if (!this.synth) {
      console.error("Speech synthesis not supported");
      return false;
    }
    return true;
  }

  stopSpeaking() {
    if (this.synth) {
      this.synth.cancel();
      this.speaking = false;
      this.currentUtterance = null;
    }
  }

  toggleVoice() {
    // If not activated yet, don't silently enable it
    if (!this.voiceActivated) return false;

    this.voiceEnabled = !this.voiceEnabled;

    if (!this.voiceEnabled) {
      this.stopSpeaking();
    }

    return this.voiceEnabled;
  }

  enableVoice() {
    if (!this.voiceActivated) {
      const ok = this.initVoice();
      if (!ok) return false;
    }

    this.voiceEnabled = true;
    return true;
  }

  disableVoice() {
    this.voiceEnabled = false;
    this.stopSpeaking();
    return false;
  }

  setRate(rate) {
    this.rate = Math.max(0.5, Math.min(2, rate));
  }

  resetLastSpoken() {
    this.lastSpokenText = "";
  }
}

export default new NavigationService();
