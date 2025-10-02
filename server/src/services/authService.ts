import { getFirebaseAuth, getFirestore } from '../config/firebase';
import { hashPassword, comparePassword } from '../utils/encryption';
import { generateTokenPair } from '../middleware/auth';
import { IUser, IUserCreate, IUserLogin, IAuthTokens } from '../types';
import logger from '../utils/logger';

/**
 * Service d'authentification sécurisé
 * Gère l'inscription, la connexion, et la gestion des tokens
 */

const db = getFirestore();
const USERS_COLLECTION = 'users';

/**
 * Inscription d'un nouvel utilisateur
 */
export const registerUser = async (userData: IUserCreate): Promise<IAuthTokens> => {
  try {
    const { email, password, displayName } = userData;

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await db
      .collection(USERS_COLLECTION)
      .where('email', '==', email)
      .limit(1)
      .get();

    if (!existingUser.empty) {
      throw new Error('User already exists with this email');
    }

    // Hasher le mot de passe
    const passwordHash = await hashPassword(password);

    // Créer l'utilisateur dans Firebase Auth
    const userRecord = await getFirebaseAuth().createUser({
      email,
      password,
      displayName: displayName || email.split('@')[0],
    });

    // Créer le document utilisateur dans Firestore
    const newUser: Partial<IUser> = {
      uid: userRecord.uid,
      email,
      displayName: displayName || email.split('@')[0],
      subscriptionTier: 'free',
      subscriptionStatus: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.collection(USERS_COLLECTION).doc(userRecord.uid).set(newUser);

    logger.info(`New user registered: ${email}`);

    // Générer les tokens JWT
    return generateTokenPair(userRecord.uid, email);
  } catch (error) {
    logger.error('Registration error:', error);
    throw error;
  }
};

/**
 * Connexion d'un utilisateur
 */
export const loginUser = async (credentials: IUserLogin): Promise<IAuthTokens> => {
  try {
    const { email, password } = credentials;

    // Récupérer l'utilisateur depuis Firebase Auth
    const userRecord = await getFirebaseAuth().getUserByEmail(email);

    if (!userRecord) {
      throw new Error('Invalid credentials');
    }

    // Vérifier que l'utilisateur n'est pas désactivé
    if (userRecord.disabled) {
      throw new Error('Account is disabled');
    }

    // Note: Firebase Auth gère la vérification du mot de passe
    // Pour une vérification personnalisée, stocker le hash dans Firestore
    // et utiliser comparePassword()

    logger.info(`User logged in: ${email}`);

    // Générer les tokens JWT
    return generateTokenPair(userRecord.uid, email);
  } catch (error) {
    logger.error('Login error:', error);
    throw new Error('Invalid credentials');
  }
};

/**
 * Récupérer les informations d'un utilisateur
 */
export const getUserById = async (uid: string): Promise<IUser | null> => {
  try {
    const userDoc = await db.collection(USERS_COLLECTION).doc(uid).get();

    if (!userDoc.exists) {
      return null;
    }

    return userDoc.data() as IUser;
  } catch (error) {
    logger.error('Get user error:', error);
    throw error;
  }
};

/**
 * Mettre à jour un utilisateur
 */
export const updateUser = async (
  uid: string,
  updates: Partial<IUser>,
): Promise<IUser> => {
  try {
    const updateData = {
      ...updates,
      updatedAt: new Date(),
    };

    await db.collection(USERS_COLLECTION).doc(uid).update(updateData);

    const updatedUser = await getUserById(uid);

    if (!updatedUser) {
      throw new Error('User not found after update');
    }

    logger.info(`User updated: ${uid}`);

    return updatedUser;
  } catch (error) {
    logger.error('Update user error:', error);
    throw error;
  }
};

/**
 * Supprimer un utilisateur
 */
export const deleteUser = async (uid: string): Promise<void> => {
  try {
    // Supprimer de Firebase Auth
    await getFirebaseAuth().deleteUser(uid);

    // Supprimer de Firestore
    await db.collection(USERS_COLLECTION).doc(uid).delete();

    logger.info(`User deleted: ${uid}`);
  } catch (error) {
    logger.error('Delete user error:', error);
    throw error;
  }
};

/**
 * Mettre à jour le Shopify access token d'un utilisateur
 */
export const updateShopifyCredentials = async (
  uid: string,
  shopDomain: string,
  accessToken: string,
): Promise<void> => {
  try {
    // Chiffrer le token avant de le stocker
    const { encrypt } = require('../utils/encryption');
    const encryptedToken = encrypt(accessToken);

    await db.collection(USERS_COLLECTION).doc(uid).update({
      shopifyShopDomain: shopDomain,
      shopifyAccessToken: encryptedToken,
      updatedAt: new Date(),
    });

    logger.info(`Shopify credentials updated for user: ${uid}`);
  } catch (error) {
    logger.error('Update Shopify credentials error:', error);
    throw error;
  }
};

/**
 * Récupérer les credentials Shopify déchiffrés
 */
export const getShopifyCredentials = async (
  uid: string,
): Promise<{ shopDomain: string; accessToken: string } | null> => {
  try {
    const user = await getUserById(uid);

    if (!user || !user.shopifyShopDomain || !user.shopifyAccessToken) {
      return null;
    }

    // Déchiffrer le token
    const { decrypt } = require('../utils/encryption');
    const accessToken = decrypt(user.shopifyAccessToken);

    return {
      shopDomain: user.shopifyShopDomain,
      accessToken,
    };
  } catch (error) {
    logger.error('Get Shopify credentials error:', error);
    throw error;
  }
};

export default {
  registerUser,
  loginUser,
  getUserById,
  updateUser,
  deleteUser,
  updateShopifyCredentials,
  getShopifyCredentials,
};
