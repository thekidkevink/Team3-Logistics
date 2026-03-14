// Simple text-to-speech service
class NavigationService {
  constructor() {
    this.synth = window.speechSynthesis;
    this.speaking = false;
    this.currentUtterance = null;
    this.voiceEnabled = true;
    this.volume = 1;
    this.rate = 1; // 1 is normal speed
  }

  // Initialize voice (call this after user interaction)
  initVoice() {
    if (!this.synth) {
      console.error("Speech synthesis not supported");
      return false;
    }
    return true;
  }

  // Speak a navigation instruction
  speakInstruction(instruction, priority = "normal") {
    if (!this.voiceEnabled || !this.initVoice()) return;

    // Stop current speech if priority is high
    if (priority === "high" && this.speaking) {
      this.stopSpeaking();
    }

    // Don't interrupt if already speaking (for normal priority)
    if (this.speaking && priority === "normal") return;

    const utterance = new SpeechSynthesisUtterance(instruction);

    // Configure voice
    utterance.volume = this.volume;
    utterance.rate = this.rate;
    utterance.pitch = 1;
    utterance.lang = "en-US";

    // Get a good voice
    const voices = this.synth.getVoices();
    const preferredVoice = voices.find(
      (voice) =>
        voice.name.includes("Google") || voice.name.includes("Microsoft"),
    );
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    // Events
    utterance.onstart = () => {
      this.speaking = true;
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

  // Stop current speech
  stopSpeaking() {
    if (this.synth && this.speaking) {
      this.synth.cancel();
      this.speaking = false;
      this.currentUtterance = null;
    }
  }

  // Toggle voice on/off
  toggleVoice() {
    this.voiceEnabled = !this.voiceEnabled;
    if (!this.voiceEnabled) {
      this.stopSpeaking();
    }
    return this.voiceEnabled;
  }

  // Set speech rate (0.5 to 2)
  setRate(rate) {
    this.rate = Math.max(0.5, Math.min(2, rate));
  }
}

export default new NavigationService();
