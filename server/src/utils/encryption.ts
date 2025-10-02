import crypto from 'crypto';
import config from '../config';

/**
 * Service de chiffrement AES-256-GCM pour les données sensibles
 * Utilise un algorithme de chiffrement authentifié pour garantir l'intégrité
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 64;

/**
 * Chiffre une chaîne de caractères avec AES-256-GCM
 * @param text Texte à chiffrer
 * @returns Texte chiffré encodé en base64 (format: iv:authTag:encrypted)
 */
export const encrypt = (text: string): string => {
  try {
    // Générer un IV aléatoire
    const iv = crypto.randomBytes(IV_LENGTH);

    // Créer le cipher
    const cipher = crypto.createCipheriv(
      ALGORITHM,
      Buffer.from(config.encryptionKey, 'utf-8'),
      iv,
    );

    // Chiffrer les données
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    // Obtenir le tag d'authentification
    const authTag = cipher.getAuthTag();

    // Retourner le format: iv:authTag:encrypted (tous en base64)
    return `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted}`;
  } catch (error) {
    throw new Error(`Encryption failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Déchiffre une chaîne chiffrée avec AES-256-GCM
 * @param encryptedData Données chiffrées (format: iv:authTag:encrypted)
 * @returns Texte déchiffré
 */
export const decrypt = (encryptedData: string): string => {
  try {
    // Séparer les composants
    const parts = encryptedData.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format');
    }

    const iv = Buffer.from(parts[0], 'base64');
    const authTag = Buffer.from(parts[1], 'base64');
    const encrypted = parts[2];

    // Créer le decipher
    const decipher = crypto.createDecipheriv(
      ALGORITHM,
      Buffer.from(config.encryptionKey, 'utf-8'),
      iv,
    );

    // Définir le tag d'authentification
    decipher.setAuthTag(authTag);

    // Déchiffrer les données
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (error) {
    throw new Error(`Decryption failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Hash un mot de passe avec bcrypt
 * @param password Mot de passe en clair
 * @returns Hash du mot de passe
 */
export const hashPassword = async (password: string): Promise<string> => {
  const bcrypt = require('bcryptjs');
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
};

/**
 * Vérifie un mot de passe contre son hash
 * @param password Mot de passe en clair
 * @param hash Hash du mot de passe
 * @returns true si le mot de passe correspond
 */
export const comparePassword = async (
  password: string,
  hash: string,
): Promise<boolean> => {
  const bcrypt = require('bcryptjs');
  return bcrypt.compare(password, hash);
};

/**
 * Génère un token sécurisé aléatoire
 * @param length Longueur du token (par défaut 32)
 * @returns Token aléatoire en hexadécimal
 */
export const generateSecureToken = (length: number = 32): string => {
  return crypto.randomBytes(length).toString('hex');
};

/**
 * Hash une valeur avec SHA-256
 * @param value Valeur à hasher
 * @returns Hash SHA-256 en hexadécimal
 */
export const sha256Hash = (value: string): string => {
  return crypto.createHash('sha256').update(value).digest('hex');
};

/**
 * Vérifie l'intégrité d'une signature HMAC
 * @param data Données à vérifier
 * @param signature Signature HMAC
 * @param secret Secret utilisé pour la signature
 * @returns true si la signature est valide
 */
export const verifyHmacSignature = (
  data: string,
  signature: string,
  secret: string,
): boolean => {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('hex');

  // Utiliser timingSafeEqual pour éviter les attaques par timing
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature),
  );
};
