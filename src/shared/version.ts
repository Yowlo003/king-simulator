declare const __APP_VERSION__: string | undefined;

export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.15.0';
export const VERSION_LABEL = `v${APP_VERSION}`;
