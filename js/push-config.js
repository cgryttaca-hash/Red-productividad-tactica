import { FIREBASE_CONFIG } from './firebase-config.js';

export const PUSH_CONFIG = Object.freeze({
  apiBaseUrl: 'https://us-central1-' + FIREBASE_CONFIG.projectId + '.cloudfunctions.net/agendaPush'
});
