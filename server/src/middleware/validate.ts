import { Request, Response, NextFunction } from 'express';
import { z, ZodError } from 'zod';
import logger from '../utils/logger';

/**
 * Middleware de validation générique utilisant Zod
 * Valide les données de la requête (body, query, params) contre un schéma Zod
 */
export const validate = (schema: z.ZodSchema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Déterminer quelle partie de la requête valider
      const dataToValidate = {
        ...req.body,
        ...req.query,
        ...req.params,
      };

      // Valider les données
      const validatedData = await schema.parseAsync(dataToValidate);

      // Remplacer les données par les données validées et transformées
      req.body = validatedData;

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        // Formater les erreurs de validation Zod
        const errors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        logger.warn(`Validation failed: ${JSON.stringify(errors)}`);

        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          errors,
        });
      }

      // Erreur inattendue
      logger.error('Unexpected validation error:', error);

      return res.status(500).json({
        success: false,
        error: 'An error occurred during validation',
      });
    }
  };
};

/**
 * Middleware pour valider uniquement le body
 */
export const validateBody = (schema: z.ZodSchema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = await schema.parseAsync(req.body);
      req.body = validatedData;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        return res.status(400).json({
          success: false,
          error: 'Invalid request body',
          errors,
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Validation error',
      });
    }
  };
};

/**
 * Middleware pour valider uniquement les query parameters
 */
export const validateQuery = (schema: z.ZodSchema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = await schema.parseAsync(req.query);
      req.query = validatedData as any;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        return res.status(400).json({
          success: false,
          error: 'Invalid query parameters',
          errors,
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Validation error',
      });
    }
  };
};

/**
 * Middleware pour valider uniquement les params
 */
export const validateParams = (schema: z.ZodSchema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = await schema.parseAsync(req.params);
      req.params = validatedData as any;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        return res.status(400).json({
          success: false,
          error: 'Invalid URL parameters',
          errors,
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Validation error',
      });
    }
  };
};

export default {
  validate,
  validateBody,
  validateQuery,
  validateParams,
};
