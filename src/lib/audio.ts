"use client";

/**
 * One single HTMLAudioElement for the whole app. It lives outside React so that
 * navigating between routes never recreates the element and playback continues.
 */
let audioElement: HTMLAudioElement | null = null;

export function getAudioElement(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!audioElement) {
    audioElement = new Audio();
    audioElement.preload = "metadata";
  }
  return audioElement;
}

export function describeAudioError(audio: HTMLAudioElement): string {
  const code = audio.error?.code;
  switch (code) {
    case MediaError.MEDIA_ERR_ABORTED:
      return "Playback was interrupted. Try the track again.";
    case MediaError.MEDIA_ERR_NETWORK:
      return "The audio file could not be downloaded. Check your connection and try again.";
    case MediaError.MEDIA_ERR_DECODE:
      return "This audio file is corrupted and cannot be played.";
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      return "This track's audio format is not supported or the file is unavailable.";
    default:
      return "This track could not be played. Please try another one.";
  }
}
