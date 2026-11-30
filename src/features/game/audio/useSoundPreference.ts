import { useState } from "react";
import { soundEnabledForPreference } from "./soundPreferences.ts";

const SOUND_ENABLED_KEY = "pr-detective-sound-enabled";

function loadSoundPreference(): boolean {
  try {
    return soundEnabledForPreference(window.localStorage.getItem(SOUND_ENABLED_KEY));
  } catch {
    return true;
  }
}

export default function useSoundPreference() {
  const [soundEnabled, setSoundEnabled] = useState(loadSoundPreference);

  function toggleSound() {
    const enabled = !soundEnabled;
    setSoundEnabled(enabled);
    try {
      window.localStorage.setItem(SOUND_ENABLED_KEY, String(enabled));
    } catch {
      // Keep the session preference if storage is unavailable.
    }
  }

  return { soundEnabled, toggleSound };
}
