# AI E-commerce Analytics Dashboard - Backend API

Backend sécurisé de niveau production pour le SaaS d'analytics e-commerce avec IA.

## 🚀 Fonctionnalités

### ✅ Sécurité Maximale
- **Authentification JWT** avec refresh tokens
- **Encryption AES-256-GCM** pour données sensibles
- **Rate limiting** global et par endpoint
- **Helmet.js** pour headers HTTP sécurisés
- **CORS** configuré de manière stricte
- **Validation Zod** sur toutes les entrées
- **Sanitization** contre injections NoSQL
- **HPP** protection contre pollution des paramètres
- **HMAC verification** pour webhooks Shopify

### 🔐 Authentification
- Inscription/Connexion avec Firebase Auth
- Tokens JWT avec expiration courte (15 min)
- Refresh tokens pour renouvellement sécurisé
- Middleware d'authentification robuste

### 🛍️ Intégration Shopify
- OAuth 2.0 complet avec vérification HMAC
- Récupération automatique des commandes
- Calcul de statistiques en temps réel
- Analyse des produits les plus vendus
- Stockage sécurisé des access tokens (chiffrés)

### 🤖 Intelligence Artificielle
- Génération d'insights avec OpenAI GPT-4
- Prévisions de ventes basées sur l'historique
- Analyse de tendances produits
- Recommandations actionnables
- Rate limiting pour contrôler les coûts API

### 💳 Paiements Stripe
- Création de sessions de checkout
- Gestion complète des abonnements (Basic, Pro)
- Webhooks sécurisés avec vérification de signature
- Portail client pour gestion autonome
- Support multi-tiers (Free, Basic, Pro)

### 📊 Analytics
- Statistiques globales e-commerce
- Tendances de ventes historiques
- Prévisions IA
- Dashboard complet
- Métriques de conversion

### 📝 Logging & Monitoring
- Winston pour logs structurés
- Rotation automatique des fichiers de logs
- Intégration Sentry (optionnelle)
- Logs de toutes les erreurs et activités suspectes
- Métriques de performance HTTP

## 🛠️ Technologies

- **Node.js** + **Express** + **TypeScript**
- **Firebase Admin SDK** (Auth + Firestore)
- **Zod** pour validation
- **JWT** pour authentification
- **Stripe** pour paiements
- **OpenAI** pour IA
- **Shopify API** pour intégration e-commerce
- **Winston** pour logging
- **Helmet**, **CORS**, **Rate Limiting** pour sécurité

## 📦 Installation

### Prérequis
- Node.js >= 18
- npm ou yarn
- Compte Firebase (pour Auth et Database)
- Clé API OpenAI (pour insights IA)
- Compte Stripe (pour paiements)
- App Shopify (pour intégration e-commerce)

### Étapes

1. **Installer les dépendances**
```bash
cd server
npm install
```

2. **Configurer les variables d'environnement**
```bash
cp .env.example .env
# Éditer .env avec vos clés API
```

3. **Variables d'environnement critiques**

Créer un fichier `.env` avec:

```env
# JWT - GÉNÉRER DES SECRETS FORTS (>32 caractères)
JWT_SECRET=votre-secret-super-long-et-complexe-ici
JWT_REFRESH_SECRET=votre-refresh-secret-super-long-ici

# Encryption - EXACTEMENT 32 caractères pour AES-256
ENCRYPTION_KEY=12345678901234567890123456789012

# OpenAI
OPENAI_API_KEY=sk-votre-clé-openai

# Firebase
FIREBASE_PROJECT_ID=votre-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@projet.iam.gserviceaccount.com

# Stripe
STRIPE_SECRET_KEY=sk_test_votre_clé
STRIPE_WEBHOOK_SECRET=whsec_votre_secret
STRIPE_PRICE_ID_BASIC=price_votre_plan_basic
STRIPE_PRICE_ID_PRO=price_votre_plan_pro

# Shopify
SHOPIFY_API_KEY=votre_api_key
SHOPIFY_API_SECRET=votre_api_secret
```

4. **Démarrer en développement**
```bash
npm run dev
```

5. **Build pour production**
```bash
npm run build
npm start
```

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/me` - Profil utilisateur
- `PATCH /api/auth/profile` - Mise à jour profil
- `POST /api/auth/logout` - Déconnexion

### Shopify
- `GET /api/shopify/auth` - Initier OAuth
- `GET /api/shopify/callback` - Callback OAuth
- `GET /api/shopify/stats` - Statistiques Shopify
- `GET /api/shopify/top-products` - Top produits
- `DELETE /api/shopify/disconnect` - Déconnecter Shopify

### Analytics
- `GET /api/analytics/stats` - Statistiques globales
- `GET /api/analytics/insights` - Insights IA
- `GET /api/analytics/sales-trend` - Tendances ventes
- `GET /api/analytics/forecast` - Prévisions IA
- `GET /api/analytics/product-trends` - Tendances produits
- `GET /api/analytics/dashboard` - Dashboard complet

### Subscriptions
- `GET /api/subscriptions/plans` - Plans disponibles
- `POST /api/subscriptions/create-checkout` - Créer checkout
- `POST /api/subscriptions/create-portal` - Portail client
- `GET /api/subscriptions/current` - Abonnement actuel
- `POST /api/subscriptions/cancel` - Annuler abonnement
- `POST /api/subscriptions/update` - Changer de plan

### Webhooks
- `POST /api/webhooks/stripe` - Webhooks Stripe

## 🔒 Sécurité

### Recommandations Production

1. **Secrets forts**
   - JWT_SECRET >= 64 caractères
   - ENCRYPTION_KEY = exactement 32 caractères
   - Utiliser un générateur de secrets cryptographiques

2. **HTTPS obligatoire**
   - Configurer un certificat SSL
   - Forcer HTTPS en production

3. **Rate Limiting**
   - Ajuster selon votre charge
   - Surveiller les abus

4. **Logging**
   - Activer Sentry en production
   - Configurer les alertes

5. **Firestore Security Rules**
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

## 🧪 Tests

```bash
# Tests unitaires
npm test

# Tests avec coverage
npm run test:watch

# Type checking
npm run type-check

# Linting
npm run lint
```

## 📈 Monitoring

### Logs
- Logs développement: console
- Logs production: fichiers rotatifs dans `/logs`
- Erreurs: `logs/error-YYYY-MM-DD.log`
- Tous les logs: `logs/combined-YYYY-MM-DD.log`

### Métriques
- Health check: `GET /health`
- Intégration Sentry (optionnelle)
- Winston logging avec niveaux

## 🚢 Déploiement

### Option 1: Railway
```bash
# Installer Railway CLI
npm i -g @railway/cli

# Login
railway login

# Deploy
railway up
```

### Option 2: Render
1. Connecter le repo GitHub
2. Configurer les variables d'environnement
3. Déployer automatiquement

### Option 3: VPS (DigitalOcean, AWS, etc.)
```bash
# Build
npm run build

# Utiliser PM2 pour process management
npm i -g pm2
pm2 start dist/server.js --name "analytics-api"
pm2 save
pm2 startup
```

## 📋 Scripts

- `npm run dev` - Développement avec hot reload
- `npm run build` - Build TypeScript
- `npm start` - Démarrer en production
- `npm test` - Lancer les tests
- `npm run lint` - Vérifier le code
- `npm run format` - Formatter le code

## 🤝 Support

Pour tout problème ou question:
1. Vérifier les logs dans `/logs`
2. Vérifier la configuration `.env`
3. Consulter la documentation des services (Firebase, Stripe, Shopify, OpenAI)

## 📝 License

MIT
