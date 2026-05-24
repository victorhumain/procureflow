# ProcureFlow — Gestion & Comparaison de Tarifs Fournisseurs

Application desktop (Electron) de gestion budgétaire et de comparaison de fournisseurs pour activité d'achat-revente.

---

## Stack Technique

| Couche      | Technologie                              |
|-------------|------------------------------------------|
| Frontend    | React 18 · TypeScript strict · Tailwind CSS |
| Desktop     | Electron 28                              |
| Backend     | Express 4 (embarqué dans Electron)       |
| Base de données | MySQL 8 (via mysql2 + prepared statements) |
| Export/Import | ExcelJS (fichiers .xlsx multi-onglets) |
| Validation  | Zod (schémas backend)                    |

---

## Prérequis

- **Node.js** ≥ 18
- **MySQL** 8.x (local ou Docker)
- **npm** ≥ 9

---

## Installation

```bash
# 1. Cloner et installer les dépendances
npm install

# 2. Configurer la base de données
# Créer la base MySQL :
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS procureflow_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 3. Variables d'environnement (optionnel — valeurs par défaut dans connection.ts)
cp .env.example .env
# Éditer .env si votre MySQL n'est pas root/localhost/3306

# 4. Créer les tables
npm run db:migrate

# 5. Peupler avec des données de démo
npm run db:seed
```

---

## Lancement en développement

```bash
npm run dev
```

Cela démarre en parallèle :
- **Vite** sur `http://localhost:5173` (React hot-reload)
- **Express** sur `http://localhost:3001` (API REST avec tsx watch)
- **Electron** (attend Vite puis ouvre la fenêtre desktop)

---

## Build de production

```bash
# Compiler TypeScript + bundler Vite
npm run build

# Packager l'application Electron (installeur .exe / .dmg / .AppImage)
npm run build:electron
```

---

## Structure du projet

```
procureflow/
├── electron/
│   ├── main.js          # Processus principal Electron
│   └── preload.js       # Bridge sécurisé contextBridge
│
├── src/                 # Frontend React + TypeScript
│   ├── types/index.ts   # Modèles de données stricts (Produit, Fournisseur, Commande…)
│   ├── lib/
│   │   ├── api.ts       # Client HTTP centralisé (fetch vers Express)
│   │   └── utils.ts     # Formatage + algorithmes comparaison prix
│   ├── hooks/
│   │   ├── useProduits.ts   # Gestion catalogue (CRUD + fournisseurs)
│   │   └── useCommande.ts   # Gestion commande + optimisation
│   ├── components/
│   │   ├── ui/index.tsx     # Composants atomiques (Button, Badge, Modal, Toast…)
│   │   └── layout/
│   │       ├── Sidebar.tsx
│   │       └── Header.tsx
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── Catalogue.tsx    # Comparateur fournisseurs
│   │   ├── Commande.tsx     # Module commande + optimisation
│   │   └── ImportExport.tsx
│   ├── App.tsx          # Routage + layout global + dark mode
│   └── main.tsx         # Point d'entrée React
│
├── server/              # Backend Express + TypeScript
│   ├── db/connection.ts         # Pool MySQL + query/execute helpers
│   ├── models/
│   │   ├── produitModel.ts      # CRUD Produits (prepared statements)
│   │   └── fournisseurModel.ts  # CRUD Fournisseurs + algo meilleur prix
│   ├── controllers/
│   │   ├── produitController.ts # Handlers HTTP + validation Zod
│   │   └── excelController.ts   # Import/Export Excel
│   ├── services/
│   │   └── excelService.ts      # Génération/lecture .xlsx (ExcelJS)
│   └── index.ts                 # Routes Express + démarrage serveur
│
└── scripts/
    ├── migrate.ts       # Création des tables MySQL (idempotent)
    └── seed.ts          # Données de démonstration
```

---

## Variables d'environnement

Créer un fichier `.env` à la racine :

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=votre_mot_de_passe
DB_NAME=procureflow_db
PORT=3001
```

---

## API REST (port 3001)

| Méthode | Route                          | Description                         |
|---------|--------------------------------|-------------------------------------|
| GET     | /api/produits                  | Liste produits + meilleur fournisseur |
| GET     | /api/produits?q=terme          | Recherche produits                  |
| GET     | /api/produits/:id              | Détail produit                      |
| POST    | /api/produits                  | Créer un produit                    |
| PATCH   | /api/produits/:id              | Modifier un produit                 |
| DELETE  | /api/produits/:id              | Supprimer un produit                |
| GET     | /api/produits/:id/fournisseurs | Fournisseurs d'un produit           |
| POST    | /api/fournisseurs              | Associer un fournisseur             |
| PATCH   | /api/fournisseurs/:id          | Modifier un fournisseur             |
| DELETE  | /api/fournisseurs/:id          | Supprimer un fournisseur            |
| GET     | /api/excel/export              | Télécharger le fichier Excel        |
| POST    | /api/excel/import              | Importer un fichier Excel/CSV       |
| GET     | /api/excel/operations          | Historique des opérations           |
| GET     | /health                        | Santé du serveur                    |

---

## Sécurité

- **Toutes** les requêtes SQL utilisent des **prepared statements** (paramètres `?`) — aucune injection SQL possible.
- L'API Express n'est accessible qu'en local (CORS restreint à `localhost:5173` en dev).
- Le preload Electron utilise `contextBridge` — aucune API Node.js exposée directement au renderer.

---

## Format Excel attendu pour l'import

### Onglet "Produits"
| Col A | Col B | Col C | Col D | Col E |
|-------|-------|-------|-------|-------|
| id    | nom   | sku   | catégorie | stock |

### Onglet "Fournisseurs"
| Col A | Col B | Col C | Col D | Col E | Col F | Col G | Col H |
|-------|-------|-------|-------|-------|-------|-------|-------|
| id    | produit_id | nom | prix_unitaire | frais_port | delai_livraison | minimum_commande | notes |
