import admin from 'firebase-admin';
import config from './index';
import logger from '../utils/logger';

/**
 * Initialise Firebase Admin SDK avec authentification sécurisée
 */
let firebaseApp: admin.app.App | null = null;

export const initializeFirebase = (): admin.app.App => {
  try {
    // Éviter la réinitialisation multiple
    if (firebaseApp) {
      return firebaseApp;
    }

    // Vérifier que les credentials Firebase sont configurés
    if (
      !config.firebase.projectId ||
      !config.firebase.privateKey ||
      !config.firebase.clientEmail
    ) {
      logger.warn(
        'Firebase credentials not configured. Firebase functionality will be limited.',
      );

      // Retourner une app mock pour le développement
      if (config.nodeEnv === 'development') {
        logger.info('Using mock Firebase in development mode');
        return {} as admin.app.App;
      }

      throw new Error('Firebase credentials are required in production');
    }

    // Initialiser Firebase Admin avec les credentials
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: config.firebase.projectId,
        privateKey: config.firebase.privateKey,
        clientEmail: config.firebase.clientEmail,
      }),
      databaseURL: config.firebase.databaseURL,
    });

    logger.info('Firebase Admin SDK initialized successfully');
    return firebaseApp;
  } catch (error) {
    logger.error('Failed to initialize Firebase Admin SDK', error);
    throw error;
  }
};

/**
 * Retourne l'instance Firebase Auth
 */
export const getFirebaseAuth = (): admin.auth.Auth => {
  if (!firebaseApp) {
    firebaseApp = initializeFirebase();
  }
  return admin.auth(firebaseApp);
};

/**
 * Retourne l'instance Firestore
 */
export const getFirestore = (): admin.firestore.Firestore => {
  if (!firebaseApp) {
    firebaseApp = initializeFirebase();
  }
  return admin.firestore(firebaseApp);
};

/**
 * Retourne l'instance Realtime Database
 */
export const getDatabase = (): admin.database.Database => {
  if (!firebaseApp) {
    firebaseApp = initializeFirebase();
  }
  return admin.database(firebaseApp);
};

export default {
  initializeFirebase,
  getFirebaseAuth,
  getFirestore,
  getDatabase,
};
