/**
 * @yourorg/protected-content - Capture Detection
 * Steps 4 & 8: PrintScreen detection, screenshot shortcuts, focus/visibility/fullscreen monitoring.
 */

import { triggerBlackout, setPersistentBlackout, syncOverlayParent } from './overlay';
import { syncWatermarkParent } from './watermark';
import { CaptureEvent } from './types';

let captureCleanup: (() => void) | null = null;

/**
 * Checks if a keyboard event corresponds to PrintScreen.
 */
export function isPrintScreenKey(e: KeyboardEvent): boolean {
  return (
    e.key === 'PrintScreen' ||
    e.code === 'PrintScreen' ||
    e.key === 'Snapshot' ||
    (e as unknown as { keyCode: number }).keyCode === 44
  );
}

/**
 * Checks if a keyboard event corresponds to common OS screenshot shortcuts.
 */
export function isScreenshotShortcut(e: KeyboardEvent): boolean {
  // Windows: Win + Shift + S (Meta + Shift + S)
  if (e.shiftKey && (e.metaKey || (e.ctrlKey && e.altKey)) && (e.key === 's' || e.key === 'S' || e.code === 'KeyS')) {
    return true;
  }

  // macOS: Cmd + Shift + 3 / 4 / 5
  if (e.metaKey && e.shiftKey && ['3', '4', '5'].includes(e.key)) {
    return true;
  }

  // Alt + PrintScreen (active window screenshot)
  if (e.altKey && isPrintScreenKey(e)) {
    return true;
  }

  return false;
}

/**
 * Checks if the user pressed a pre-screenshot OS modifier key so we can black out
 * the screen BEFORE the OS intercepts Win+Shift+S / Cmd+Shift+3/4/5 and freezes the display buffer.
 */
export function isPreScreenshotModifier(e: KeyboardEvent): boolean {
  const isMac =
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');

  const isMetaKey =
    e.key === 'Meta' ||
    e.key === 'OS' ||
    e.code === 'MetaLeft' ||
    e.code === 'MetaRight';

  if (!isMac) {
    // On Windows/Linux, pressing the Windows/Super key is not used for typing inside webpages
    return isMetaKey;
  }

  // On macOS, Cmd+Shift is the prefix for Cmd+Shift+3/4/5
  return Boolean(e.metaKey && e.shiftKey);
}

/**
 * Checks if a keyboard event corresponds to DevTools, save-page, or view-source shortcuts.
 */
export function isDevtoolsOrSaveShortcut(e: KeyboardEvent): string | null {
  const key = (e.key || '').toLowerCase();

  if (e.key === 'F12') return 'F12';

  const mod = e.ctrlKey || e.metaKey;
  if (!mod) return null;

  if (e.shiftKey && ['i', 'j', 'c'].includes(key)) {
    return `Mod+Shift+${key.toUpperCase()}`;
  }

  // macOS Cmd+Opt+I/J/C
  if (e.metaKey && e.altKey && ['i', 'j', 'c'].includes(key)) {
    return `Cmd+Opt+${key.toUpperCase()}`;
  }

  if (key === 'u') return 'Mod+U';
  if (key === 's') return 'Mod+S';

  return null;
}

/**
 * Clears or overwrites the system clipboard if browser permission permits.
 */
export async function attemptClipboardScrub(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText('');
    } catch {
      // Browsers often require active document focus or user gesture to write to clipboard
    }
  }
}

/**
 * Enables screenshot and capture detection listeners.
 */
export function enableCaptureDetection(options: {
  blackoutDuration?: number;
  blurProtection?: boolean;
  blurMode?: 'timed' | 'persistent';
  devtoolsProtection?: boolean;
  onAttempt?: (event: CaptureEvent) => void;
}): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  if (captureCleanup) {
    captureCleanup();
    captureCleanup = null;
  }

  const blackoutDuration = options.blackoutDuration ?? 800;
  const blurProtection = options.blurProtection ?? false;
  const blurMode = options.blurMode ?? 'timed';
  const devtoolsProtection = options.devtoolsProtection ?? true;
  const onAttempt = options.onAttempt;

  const handleCaptureTrigger = (source: string): void => {
    // Step 4: PrintScreen -> Black screen -> ~500-1000ms -> Restore website
    triggerBlackout(blackoutDuration);
    attemptClipboardScrub();

    if (onAttempt) {
      onAttempt({
        type: 'printscreen',
        timestamp: Date.now(),
        detail: `Capture triggered by ${source}`,
      });
    }
  };

  // 1. Keydown listener for PrintScreen and screenshot shortcuts
  const handleKeyDown = (e: KeyboardEvent): void => {
    if (isPrintScreenKey(e)) {
      e.preventDefault();
      handleCaptureTrigger('keydown:PrintScreen');
      return;
    }

    if (isScreenshotShortcut(e)) {
      e.preventDefault();
      handleCaptureTrigger('keydown:ScreenshotShortcut');
      return;
    }

    // Pre-arm blackout on Windows/Super key (or macOS Cmd+Shift) in strict blurProtection mode
    // so the screen is already black before Win+Shift+S freezes the desktop framebuffer.
    if (blurProtection && isPreScreenshotModifier(e)) {
      triggerBlackout(Math.max(blackoutDuration, 1200));
      if (onAttempt) {
        onAttempt({
          type: 'shortcut',
          timestamp: Date.now(),
          detail: `Pre-screenshot modifier detected: ${e.key || e.code}`,
        });
      }
      return;
    }

    if (devtoolsProtection) {
      const devShortcut = isDevtoolsOrSaveShortcut(e);
      if (devShortcut) {
        e.preventDefault();
        e.stopPropagation();
        triggerBlackout(blackoutDuration);
        if (onAttempt) {
          onAttempt({
            type: 'devtools',
            timestamp: Date.now(),
            detail: `Blocked shortcut: ${devShortcut}`,
          });
        }
        return;
      }
    }
  };

  // 2. Keyup listener: Some Windows keyboards fire PrintScreen on keyup
  const handleKeyUp = (e: KeyboardEvent): void => {
    if (isPrintScreenKey(e)) {
      handleCaptureTrigger('keyup:PrintScreen');
    }
  };

  // 3. Visibility changes monitoring
  // Rule: Do not assume every visibility change means a screenshot.
  const handleVisibilityChange = (): void => {
    const isHidden = document.visibilityState === 'hidden';

    if (onAttempt) {
      onAttempt({
        type: 'visibility',
        timestamp: Date.now(),
        detail: { visibilityState: document.visibilityState },
      });
    }

    if (isHidden && blurProtection) {
      if (blurMode === 'persistent') {
        setPersistentBlackout(true);
      } else {
        triggerBlackout(blackoutDuration);
      }
    } else if (!isHidden && blurProtection && blurMode === 'persistent') {
      if (typeof document.hasFocus !== 'function' || document.hasFocus()) {
        setPersistentBlackout(false);
      }
    }
  };

  // 4. Focus / Blur monitoring
  const handleWindowBlur = (): void => {
    if (onAttempt) {
      onAttempt({
        type: 'blur',
        timestamp: Date.now(),
        detail: 'window.blur',
      });
    }

    if (blurProtection) {
      if (blurMode === 'persistent') {
        setPersistentBlackout(true);
      } else {
        triggerBlackout(blackoutDuration);
      }
    }
  };

  const handleWindowFocus = (): void => {
    if (blurProtection && blurMode === 'persistent' && document.visibilityState !== 'hidden') {
      setPersistentBlackout(false);
    }
  };

  // 5. Fullscreen change monitoring — keep overlay & watermark inside fullscreen layer
  const handleFullscreenChange = (): void => {
    syncOverlayParent();
    syncWatermarkParent();

    const isFullscreen = !!(
      document.fullscreenElement ||
      (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement
    );

    if (onAttempt) {
      onAttempt({
        type: 'fullscreen',
        timestamp: Date.now(),
        detail: { isFullscreen },
      });
    }
  };

  window.addEventListener('keydown', handleKeyDown, true);
  window.addEventListener('keyup', handleKeyUp, true);
  document.addEventListener('visibilitychange', handleVisibilityChange, false);
  window.addEventListener('blur', handleWindowBlur, false);
  window.addEventListener('focus', handleWindowFocus, false);
  document.addEventListener('fullscreenchange', handleFullscreenChange, false);
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange, false);

  captureCleanup = () => {
    setPersistentBlackout(false);
    window.removeEventListener('keydown', handleKeyDown, true);
    window.removeEventListener('keyup', handleKeyUp, true);
    document.removeEventListener('visibilitychange', handleVisibilityChange, false);
    window.removeEventListener('blur', handleWindowBlur, false);
    window.removeEventListener('focus', handleWindowFocus, false);
    document.removeEventListener('fullscreenchange', handleFullscreenChange, false);
    document.removeEventListener('webkitfullscreenchange', handleFullscreenChange, false);
  };

  return captureCleanup;
}

/**
 * Disables capture detection listeners.
 */
export function disableCaptureDetection(): void {
  if (captureCleanup) {
    captureCleanup();
    captureCleanup = null;
  }
}
