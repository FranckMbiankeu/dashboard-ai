import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import config from '../config';

// Définir les niveaux de log personnalisés
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Définir les couleurs pour chaque niveau
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

winston.addColors(colors);

// Format personnalisé pour les logs
const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`,
  ),
);

// Transports pour les logs
const transports: winston.transport[] = [
  // Console transport (toujours actif en développement)
  new winston.transports.Console(),
];

// En production, ajouter des fichiers rotatifs
if (config.nodeEnv === 'production') {
  transports.push(
    // Logs d'erreurs uniquement
    new DailyRotateFile({
      filename: 'logs/error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxFiles: '30d',
      maxSize: '20m',
    }),
    // Tous les logs
    new DailyRotateFile({
      filename: 'logs/combined-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxFiles: '14d',
      maxSize: '20m',
    }),
  );
}

// Créer le logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (config.nodeEnv === 'development' ? 'debug' : 'info'),
  levels,
  format,
  transports,
  // Ne pas quitter en cas d'erreur
  exitOnError: false,
});

// Logger de requêtes HTTP
export const httpLogger = (req: any, res: any, responseTime: number) => {
  logger.http(
    `${req.method} ${req.url} ${res.statusCode} - ${responseTime}ms - ${req.ip}`,
  );
};

// Logger d'erreurs avec contexte enrichi
export const logError = (error: Error, context?: any) => {
  logger.error(
    `${error.message} ${context ? JSON.stringify(context) : ''}`,
    {
      stack: error.stack,
      ...context,
    },
  );
};

export default logger;
