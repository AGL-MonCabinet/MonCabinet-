# MonCabinet — Votre cabinet, mieux organisé.

Plateforme SaaS multi-cabinets (PWA) de gestion de cabinets médicaux et cliniques de proximité à Abidjan, Côte d’Ivoire.

## Stack technique

- **Frontend** : React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, Recharts, Lucide React, PWA (`manifest.webmanifest` + Service Worker).
- **Backend** : Java 21, Spring Boot 3.4.5, Spring Security (JWT + Refresh Token), Spring Data JPA, Flyway, OpenPDF, SpringDoc OpenAPI.
- **Base de données** : PostgreSQL 16 (et profil `h2` compatible PostgreSQL pour développement/tests rapides).

## Démarrage rapide (Windows / PowerShell)

1. Lancer le backend (avec base en mémoire H2 mode PostgreSQL ou PostgreSQL local) et le frontend :

```powershell
.\scripts\dev.ps1 -DbProfile h2
```

Ou manuellement :

```powershell
# Terminal 1 : Backend
cd backend
.\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=h2

# Terminal 2 : Frontend
cd frontend
npm install
npm run dev
```

- Application Web / PWA : `http://localhost:5173`
- API REST & Swagger UI : `http://localhost:8080/swagger-ui.html`

## Démarrage avec PostgreSQL & Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

## Comptes de démonstration (données fictives)

### Cabinet 1 : Cabinet Médical Horizon (`horizon-abidjan`, Cocody Riviera 2)

| Rôle | E-mail | Mot de passe | Périmètre |
| :--- | :--- | :--- | :--- |
| Praticien + Responsable | `dr.diallo@horizon.ci` | `Horizon2026!` | Agenda, dossiers médicaux, ordonnances PDF, pilotage |
| Responsable seul | `gerant@horizon.ci` | `Horizon2026!` | Dashboard, personnel, tarifs, abonnement (aucun accès médical) |
| Praticien | `dr.traore@horizon.ci` | `Horizon2026!` | Planning, dossiers médicaux, ordonnances |
| Secrétaire | `secretaire@horizon.ci` | `Horizon2026!` | Agenda, patients (admin), créneaux, arrivée patient, SMS |
| Caissière | `caisse@horizon.ci` | `Horizon2026!` | Factures, paiements (Espèces/Mobile Money/Carte), clôture caisse |
| Patient (OTP SMS) | `+225 07 48 12 34 56` | Code affiché en mode démo | Portail patient `/mes-rendez-vous` |

### Cabinet 2 : Clinique Sainte-Marie Marcory (`sainte-marie-marcory`, Marcory Zone 4)

- `gerant@saintemarie.ci` / `SainteMarie2026!` (permet de vérifier l'isolation stricte multi-cabinets).

## Tests automatisés

```powershell
# Tests backend (sécurité RBAC, multi-tenant, quotas, facturation, clôture)
cd backend
.\mvnw.cmd test

# Tests frontend (permissions UI, thème clair/sombre, PWA)
cd frontend
npm test
```

## Documentation

- Documentation fonctionnelle et technique complète : [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md)
- Pitch produit : [docs/PITCH_PRODUIT.md](docs/PITCH_PRODUIT.md)
- Guide utilisateur (par rôle) : [docs/GUIDE_UTILISATEUR.md](docs/GUIDE_UTILISATEUR.md)
- Architecture détaillée, modèle de données et sécurité : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Variables d'environnement : [.env.example](.env.example)
