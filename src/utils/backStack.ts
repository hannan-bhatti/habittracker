import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

/**
 * Android back button / gesture: the most recently pushed handler runs (an open
 * sheet closes, a non-Today tab returns to Today). With nothing pushed, the app exits.
 */
type Handler = () => void;
const stack: Handler[] = [];
let listening = false;

function ensureListener(): void {
  if (listening || !Capacitor.isNativePlatform()) return;
  listening = true;
  App.addListener('backButton', () => {
    const top = stack[stack.length - 1];
    if (top) top();
    else App.exitApp().catch(() => {});
  }).catch(() => {
    listening = false;
  });
}

/** Registers a back handler; call the returned function to remove it. */
export function pushBackHandler(handler: Handler): () => void {
  ensureListener();
  stack.push(handler);
  return () => {
    const i = stack.lastIndexOf(handler);
    if (i >= 0) stack.splice(i, 1);
  };
}
