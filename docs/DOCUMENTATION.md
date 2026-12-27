# Documentation MonCabinet

> **MonCabinet** — « Votre cabinet, mieux organisé »  
> Plateforme SaaS multi-cabinets de gestion pour cabinets médicaux et cliniques de proximité (1 à 5 praticiens), conçue pour le contexte d'Abidjan, Côte d'Ivoire.

---

## 1. Présentation

MonCabinet est une application web progressive (PWA) qui permet à un établissement de santé de gérer :

- la prise de rendez-vous en ligne et au secrétariat ;
- l'agenda des praticiens et les créneaux de consultation ;
- les dossiers patients (administratif + médical, selon les droits) ;
- les consultations, ordonnances et documents médicaux ;
- la facturation, les encaissements et la clôture de caisse ;
- le pilotage non-médical du cabinet (personnel, tarifs, abonnement, rapports) ;
- l'onboarding et la vérification des établissements par un portail Super Admin.

La plateforme est **multi-tenant** : plusieurs cabinets utilisent la même application, avec une isolation stricte des données par `cabinet_id`.

---

## 2. Publics et espaces

| Espace | Public | URL principale | Accès |
|---|---|---|---|
| Site public / patient | Grand public, patients | `/`, `/c/:slug`, `/reserver` | Public / authentification patient (OTP SMS) |
| Espace patient connecté | Patient | `/patient` | Rôle `PATIENT` |
| Espace professionnel | Personnel du cabinet | `/pro` | Rôles `RESPONSABLE`, `PRATICIEN`, `SECRETAIRE`, `CAISSIERE` |
| Portail Super Admin | Équipe plateforme MonCabinet | `/super-admin` | Rôle `SUPER_ADMIN` |

### Pages publiques principales
- **Accueil patients** (`/`) : découverte des établissements/praticiens.
- **Page cabinets/cliniques** (`/cabinets`) : présentation de l'offre établissement.
- **Portail cabinet** (`/c/:slug`) : page publique d'un cabinet (praticiens, motifs, tarifs, prise de RDV).
- **Réservation** (`/reserver`) : parcours de prise de rendez-vous (redirige vers l'espace patient avec contexte).
- **Inscription cabinet** (`/inscription-cabinet`) : dépôt de dossier d'onboarding.
- **Suivi de dossier** (`/suivi-dossier/:code`) : suivi de l'état du dossier d'inscription.
- **Espace patient (accès OTP)** (`/espace-patient-acces`) : connexion/inscription patient par code SMS.

### Espace patient (`/patient`)
- Accueil, recherche (médecins/cliniques), détail médecin, détail clinique.
- Réservation de rendez-vous.
- Mes rendez-vous, historique, dossier médical (vue patient), documents.
- Favoris, notifications, profil, paramètres.

### Espace professionnel (`/pro`)
- **Dashboard** : indicateurs non-médicaux de pilotage.
- **Agenda** : disponibilités, génération de créneaux, rendez-vous, arrivée patient, rappel SMS.
- **Patients** : gestion administrative des patients.
- **Dossier médical** (praticien uniquement) : dossier, consultations, ordonnances, documents médicaux.
- **Facturation / Caisse** : factures, paiements, reçus PDF, journal, clôture/réouverture.
- **Administration cabinet** (responsable) : médecins, personnel, services/motifs, tarifs, rapports, rôles/permissions, configuration post-approbation, paramètres.

### Portail Super Admin (`/super-admin`)
- Dashboard plateforme.
- Gestion des établissements et détail d'un établissement.
- Vérification des dossiers d'onboarding (documents, décision).
- Gestion des utilisateurs.
- Abonnements/plans, paiements plateforme, statistiques, support/tickets.

---

## 3. Rôles et permissions (RBAC)

Le contrôle d'accès est appliqué **côté backend** (Spring Security + règles métier) et reflété **côté frontend** (garde de routes par rôle).

| Rôle | Périmètre | Restrictions |
|---|---|---|
| `PATIENT` | Réservation, suivi de ses RDV, annulation/report, accès à son espace, consultation de son dossier côté patient, journal d'accès. | Pas d'accès au back-office cabinet ni aux dossiers d'autres patients. |
| `SECRETAIRE` | Agenda, créneaux/quotas, patients (administratif), prise de RDV, arrivée patient, rappels SMS. | Pas d'accès aux diagnostics, antécédents, allergies, ordonnances, paiements, clôture caisse. |
| `CAISSIERE` | Factures, paiements, reçus PDF, journal de caisse, clôture journalière. | Pas d'accès aux dossiers médicaux/diagnostics ni modification de RDV. |
| `PRATICIEN` | Disponibilités, planning, dossier médical complet, consultations, ordonnances, signature PDF, documents médicaux. | Accès médical limité au contexte autorisé ; chaque accès/modification sensible est tracé. |
| `RESPONSABLE` | Pilotage cabinet, personnel, praticiens, motifs/tarifs, paramètres, abonnement, rapports, réouverture de caisse. | **Pas d'accès au contenu médical** s'il ne cumule pas le rôle `PRATICIEN`. |
| `SUPER_ADMIN` | Administration plateforme : établissements, vérifications, utilisateurs, plans, paiements, stats, support. | Hors périmètre métier d'un cabinet patient/médical. |

> Un utilisateur peut cumuler des rôles (ex. `PRATICIEN + RESPONSABLE`).

---

## 4. Fonctionnalités métier clés

### 4.1 Agenda & rendez-vous
- Gestion des **disponibilités** par praticien.
- Génération de **créneaux** avec quota.
- Prise de rendez-vous (publique/patient/secrétariat) avec contrôle de disponibilité.
- Cycle de vie RDV : `PLANIFIE` → `ARRIVE` → `EN_CONSULTATION` → `TERMINE` (ou `ANNULE` / `EN_RETARD`).
- Report/annulation avec recalcul du statut du créneau.
- Rappel SMS (selon configuration du fournisseur SMS).

**Règles serveur critiques :**
- **Anti double-réservation (RG2)** : verrou pessimiste (`PESSIMISTIC_WRITE`) sur le créneau lors de la réservation.
- **Unicité RDV même jour/praticien/patient (RG4)** : refus en conflit (`409`).
- **Libération de quota (RG3)** à l'annulation/report.

### 4.2 Dossier patient & médical
- Fiche patient administrative (identité, contact, assurance, consentement).
- Dossier médical : antécédents, allergies, notes, consultations.
- Ordonnances (création, édition, signature, export PDF A4).
- Documents médicaux (métadonnées + upload/téléchargement sécurisé).
- Journalisation des accès au dossier (`acces_dossier`).

### 4.3 Facturation & caisse
- Génération automatique d'une facture `EN_ATTENTE` lors de l'arrivée du patient (selon règle métier).
- Suivi des statuts facture : `EN_ATTENTE`, `PAYEE`, `EN_RETARD`.
- Encaissements multi-modes : Espèces, Orange Money, MTN MoMo, Wave, Carte bancaire.
- Reçu de paiement PDF.
- Clôture journalière de caisse.
- Réouverture exceptionnelle par un `RESPONSABLE` avec motif.

**Règle critique (RG13)** : aucun paiement sur une journée clôturée sans réouverture autorisée.

### 4.4 Abonnement SaaS
- Essai gratuit (30 jours) puis abonnement (plan paramétrable, tarif indicatif 360 000 FCFA/an).
- Statuts : `ESSAI`, `ACTIF`, `EXPIRE`.
- En expiration, le filtre d'abonnement bloque les mutations (`403 SUBSCRIPTION_EXPIRED`) en mode lecture seule, sans suppression des données.

### 4.5 Onboarding établissement
- Inscription cabinet avec dépôt de dossier et documents.
- Suivi public du dossier par numéro/code.
- Complément/remplacement de documents.
- Vérification par Super Admin (validation/remplacement/rejet/suspension).
- Activation du compte après approbation.

### 4.6 Notifications / SMS
- Envoi de codes OTP patient et SMS de rappel/confirmation (abstraction fournisseur).
- Fournisseur configurable (`none` ou `http`).
- Mode démo : révélation du code OTP possible (`SMS_DEV_OTP_REVEAL`).

---

## 5. Architecture technique

### 5.1 Stack

| Couche | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router 7, TanStack Query, Zustand, React Hook Form + Zod, Recharts, Lucide React, Framer Motion/GSAP, Leaflet/MapLibre |
| Backend | Java 21, Spring Boot 3.4.5, Spring Web, Spring Data JPA, Spring Security, Validation, Actuator |
| Auth | JWT (access token) + refresh token rotatif (hashé SHA-256) |
| Base de données | PostgreSQL 16 (prod/dev) ; H2 en mode PostgreSQL (profil local `h2`) |
| Migrations | Flyway (`backend/src/main/resources/db/migration`) |
| PDF | OpenPDF |
| API docs | SpringDoc OpenAPI / Swagger UI |
| PWA | `manifest.webmanifest` + Service Worker (`frontend/public/sw.js`) |
| Conteneurisation | Docker / Docker Compose (PostgreSQL + backend + frontend Nginx) |

### 5.2 Structure du dépôt

```text
MonCabinet-
├── backend/                  # API Spring Boot
│   ├── src/main/java/ci/moncabinet/
│   │   ├── core/             # sécurité, erreurs, stockage, config commune
│   │   └── modules/          # modules métier (agenda, auth, billing, medical, ...)
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   ├── application-h2.yml
│   │   └── db/migration/     # migrations Flyway V1..V6
│   └── pom.xml
├── frontend/                 # SPA React + PWA
│   ├── src/
│   │   ├── pages/            # public / patient / pro / superadmin
│   │   ├── components/
│   │   ├── stores/          # Zustand (auth, thème, etc.)
│   │   ├── services/         # appels API
│   │   └── types/api.ts      # contrats TypeScript
│   └── package.json
├── docs/
│   ├── ARCHITECTURE.md
│   └── DOCUMENTATION.md      # ce document
├── scripts/dev.ps1           # démarrage local Windows
├── docker-compose.yml
└── .env.example
```

### 5.3 Modules backend

| Module | Responsabilité |
|---|---|
| `auth` | Connexion, refresh/logout, profil courant, changement/réinitialisation mot de passe |
| `tenant` | Administration cabinet (paramètres, staff, praticiens, motifs, tarifs, abonnement, permissions, checklist onboarding) |
| `agenda` | Disponibilités, créneaux, rendez-vous, rappels |
| `patient` | Patients (admin) et portail patient connecté |
| `medical` | Dossiers médicaux, consultations, ordonnances PDF, documents médicaux |
| `billing` | Factures, paiements, reçus PDF, caisse/clôtures |
| `analytics` | Dashboard/indicateurs |
| `portal` | Endpoints publics (découverte, portail cabinet, réservation publique, contact/newsletter) |
| `notification` | SMS/logique d'envoi |
| `superadmin` | Vérification établissements, gestion plateforme |
| `seed` | Données de démonstration |

### 5.4 Modèle de données (vue synthétique)

Entités principales (non exhaustif) :
- **Tenant / organisation** : `Cabinet`, `Utilisateur`, `Role`, `Praticien`, `Abonnement`, `SubscriptionPlan`.
- **Agenda** : `Disponibilite`, `Creneau`, `RendezVous`, `MotifConsultation`.
- **Patient / médical** : `Patient`, `DossierMedical`, `Consultation`, `Ordonnance`, `LigneOrdonnance`, `DocumentMedical`, `AccesDossier`.
- **Facturation** : `Facture`, `LigneFacture`, `Paiement`, `ClotureJournee`, `TarifActe`.
- **Onboarding / conformité** : `CabinetDossier`, `CabinetDocument`, `CabinetDossierHistory`.
- **Plateforme** : `SupportTicket`, `PlatformPayment`, `ContactRequest`, `NewsletterSubscription`, `SmsLog`, `RefreshToken`.

Migrations Flyway :
- `V1__init_schema.sql` : schéma initial.
- `V2__modular_platform_extensions.sql` : extensions modulaires plateforme.
- `V3__published_establishment_map.sql` : publication carte établissements.
- `V4__update_essential_subscription_prices.sql` : mise à jour tarifs.
- `V5__contact_and_newsletter.sql` : contact/newsletter.
- `V6__document_storage.sql` : stockage documents.

---

## 6. API (vue d'ensemble)

Base URL backend : `http://localhost:8080` (ou `8081` en profil `h2` selon lancement).  
Documentation interactive : **`/swagger-ui.html`** (OpenAPI).

### 6.1 Authentification (`/api/auth`)
- `POST /login` — connexion.
- `POST /refresh` — renouvellement access token.
- `POST /logout` — déconnexion.
- `GET /me` — profil utilisateur courant.
- `POST /password/change` — changement de mot de passe.
- `POST /password/forgot` / `POST /password/reset` — réinitialisation.

### 6.2 Portail public (`/api/public`)
- Découverte : `/cabinets`, `/discovery`, `/praticiens/{id}`, `/establishments/map`.
- Portail cabinet : `/cabinets/{slug}`, `/cabinets/{slug}/creneaux`.
- Réservation/OTP : `/cabinets/{slug}/sms-code`, `/cabinets/{slug}/rendez-vous`.
- Session/inscription patient : `/cabinets/{slug}/patient-session`, `/cabinets/{slug}/patient-registration`.
- Contact/newsletter : `/contact`, `/newsletter`, `/newsletter/unsubscribe`.
- Onboarding : `/onboarding/register`, `/onboarding/suivi/{numeroDossier}`, upload/download documents, `/onboarding/activate`.

### 6.3 Agenda (`/api/agenda`)
- Disponibilités : `GET/POST /disponibilites`.
- Créneaux : `POST /creneaux/generer`, `GET /creneaux`, `PATCH /creneaux/{id}`.
- Rendez-vous : `GET/POST /rendez-vous`, `PATCH /rendez-vous/{id}`, arrivée/annulation/rappel SMS.

### 6.4 Patients (`/api/patients`, `/api/patient`)
- Administration patient (cabinet) : consultation/mise à jour fiche.
- Espace patient connecté : mon espace, profil, rappel SMS, dossier médical, ordonnances/PDF, documents/téléchargement.

### 6.5 Médical (`/api/medical`)
- Dossier patient, mise à jour dossier, consultations.
- Ordonnances : liste/création/édition/signature/PDF.
- Documents médicaux : liste/création/upload/téléchargement.

### 6.6 Facturation (`/api/facturation`)
- Factures, création, détail.
- Paiements, reçu PDF, liste paiements.
- Caisse : état du jour, clôture, réouverture, historique clôtures.

### 6.7 Administration cabinet (`/api/admin`)
- Cabinet, staff, praticiens.
- Motifs/tarifs.
- Abonnement, logs SMS.
- Checklist onboarding, permissions.

### 6.8 Super Admin (`/api/super-admin`)
- Dashboard, établissements, dossiers/map profile.
- Vérifications/documents (décision, remplacement, téléchargement).
- Utilisateurs, plans, paiements, stats, tickets.

### 6.9 Analytics (`/api/dashboard`)
- `GET /overview` — vue d'ensemble indicateurs.

> Référence exacte : Swagger UI (`/swagger-ui.html`) et code des contrôleurs dans `backend/src/main/java/ci/moncabinet/modules/*/controller/`.

---

## 7. Sécurité & confidentialité

### 7.1 Mesures techniques
- **Authentification JWT** (access court) + **refresh token rotatif** stocké hashé (SHA-256).
- **RBAC** par rôles sur endpoints sensibles.
- **Isolation multi-tenant** : filtrage systématique par `cabinetId` issu du contexte de sécurité.
- **Verrouillage pessimiste** sur les opérations critiques de réservation.
- **Validation des entrées** (Bean Validation / règles service).
- **Rate limiting / protection login** (paramètres configurables).
- **CORS** configurable par environnement.
- **Stockage documents** local configurable (`APP_STORAGE_ROOT`) avec contrôle d'accès.
- **Journalisation des accès dossier** (`acces_dossier`).

### 7.2 PWA / hors-ligne
- Le Service Worker met en cache la **coque statique** (HTML/JS/CSS/icônes).
- Les routes **`/api/**` ne sont pas mises en cache**.
- Les données locales sensibles doivent être purgées lors d'un changement d'utilisateur/déconnexion (comportement prévu côté app).

### 7.3 Données personnelles & santé
- Consentement patient tracé (`consentement_donnees`, date).
- Séparation des données administratives et cliniques.
- Principe de minimisation d'accès (rôle responsable non médical).

> **Important (conformité)** : le cadre Côte d'Ivoire (notamment Loi n° 2013-450 relative à la protection des données personnelles) impose des obligations juridiques/organisationnelles (mentions, registres, base légale, sous-traitants, conservation, sécurité, formalités ARTCI le cas échéant). **Une validation juridique doit être effectuée avant mise en production réelle.**

---

## 8. Installation et exécution locale

### 8.1 Prérequis
- **Node.js** 20+ (recommandé) et npm.
- **Java 21** (JDK).
- **Maven** (ou wrapper `mvnw.cmd` fourni).
- **PostgreSQL 16** (optionnel si profil H2).

### 8.2 Démarrage rapide (Windows / PowerShell, profil H2)

```powershell
.\scripts\dev.ps1 -DbProfile h2
```

Ou manuellement :

```powershell
# Terminal 1 — Backend (H2)
cd backend
.\mvnw.cmd spring-boot:run -D"spring-boot.run.profiles=h2"

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```

Accès :
- Frontend / PWA : `http://localhost:5173`
- Backend API (profil h2 selon config) : `http://localhost:8081`
- Swagger UI : `http://localhost:8081/swagger-ui.html`

### 8.3 Démarrage avec PostgreSQL local

1. Créer une base `moncabinet` et un utilisateur PostgreSQL.
2. Configurer les variables (voir `.env.example` / `application.yml`).
3. Lancer :

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### 8.4 Démarrage avec Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

Services :
- PostgreSQL : `localhost:5432`
- Backend : `localhost:8080`
- Frontend (Nginx) : `localhost:80`

---

## 9. Variables d'environnement

Référence : `.env.example`.

| Variable | Description | Exemple / défaut |
|---|---|---|
| `SPRING_DATASOURCE_URL` | URL JDBC PostgreSQL | `jdbc:postgresql://localhost:5432/moncabinet` |
| `SPRING_DATASOURCE_USERNAME` | Utilisateur DB | `moncabinet` |
| `SPRING_DATASOURCE_PASSWORD` | Mot de passe DB | `moncabinet_secret` |
| `POSTGRES_PASSWORD` | Mot de passe Postgres (Docker) | `moncabinet_secret` |
| `JWT_SECRET` | Secret JWT (**à changer en prod**, >= 32 chars) | valeur de dev |
| `JWT_ACCESS_EXPIRATION_MS` | Durée access token | `900000` (15 min) |
| `JWT_REFRESH_EXPIRATION_MS` | Durée refresh token | `604800000` (7 jours) |
| `CORS_ALLOWED_ORIGINS` | Origines CORS autorisées | `http://localhost:5173,...` |
| `SMS_PROVIDER` | Fournisseur SMS (`none` / `http`) | `none` |
| `SMS_API_URL` | URL API SMS (si `http`) | vide |
| `SMS_API_KEY` | Clé API SMS | vide |
| `SMS_SENDER_ID` | Expéditeur SMS | `MonCabinet` |
| `SMS_DEV_OTP_REVEAL` | Affiche le code OTP en réponse (démo/dev) | `true` |
| `APP_DEMO_SEED` | Active le seed de démonstration | `true` |

Variables complémentaires (backend) :
- `PORT` (port serveur, défaut 8080).
- `APP_STORAGE_ROOT` (répertoire de stockage documents, défaut `./data/documents`).
- `APP_STORAGE_MAX_BYTES` (taille max upload, défaut 10 Mo).
- `TRUST_FORWARDED_FOR`, `RATE_LIMIT_MAX_REQUESTS`.

---

## 10. Comptes de démonstration (seed)

> Données fictives, uniquement pour environnement de démo/dev (`APP_DEMO_SEED=true`).

### Cabinet 1 — Cabinet Médical Horizon (`horizon-abidjan`, Cocody Riviera 2)

| Rôle | Identifiant | Mot de passe | Périmètre |
|---|---|---|---|
| Praticien + Responsable | `dr.diallo@horizon.ci` | `Horizon2026!` | Agenda, dossiers médicaux, ordonnances, pilotage |
| Responsable | `gerant@horizon.ci` | `Horizon2026!` | Dashboard, personnel, tarifs, abonnement (sans accès médical) |
| Praticien | `dr.traore@horizon.ci` | `Horizon2026!` | Planning, dossiers médicaux, ordonnances |
| Secrétaire | `secretaire@horizon.ci` | `Horizon2026!` | Agenda, patients (admin), créneaux, arrivée, SMS |
| Caissière | `caisse@horizon.ci` | `Horizon2026!` | Factures, paiements, clôture caisse |
| Patient (OTP SMS) | `+225 07 48 12 34 56` | Code affiché en mode démo | Portail patient `/mes-rendez-vous` |

### Cabinet 2 — Clinique Sainte-Marie Marcory (`sainte-marie-marcory`)
- `gerant@saintemarie.ci` / `SainteMarie2026!` (test d'isolation multi-cabinet).

---

## 11. Tests

### Backend (JUnit / Spring Boot)

```powershell
cd backend
.\mvnw.cmd test
```

Couvre notamment (selon la suite existante) : sécurité RBAC, isolation multi-tenant, quotas de réservation, facturation, clôture de caisse.

### Frontend (Vitest / Testing Library)

```powershell
cd frontend
npm test
```

Autres commandes utiles :

```powershell
npm run typecheck   # vérification TypeScript
npm run build       # build production
npm run preview     # prévisualisation du build
```

---

## 12. Déploiement (recommandations)

- **Définir des secrets forts** : `JWT_SECRET`, mots de passe DB, clés SMS.
- **Désactiver les aides dev** : `SMS_DEV_OTP_REVEAL=false`, `APP_DEMO_SEED=false`.
- **Configurer CORS** avec les domaines de production uniquement.
- **HTTPS obligatoire** (reverse proxy / terminaison TLS).
- **PostgreSQL managé/sauvegardé** (backups, restauration testée).
- **Stockage documents** : volume persistant sécurisé (`APP_STORAGE_ROOT`), stratégie de sauvegarde.
- **Journalisation & supervision** : logs applicatifs, health checks (`/actuator`), alerting.
- **Politique de rétention** des données de santé conforme aux obligations applicables.
- **Revue juridique/compliance** avant mise en production réelle.

---

## 13. Limites et points d'attention

- La conformité légale (données de santé, ARTCI, mentions, conservation) nécessite une validation juridique et organisationnelle.
- Le fournisseur SMS réel doit être configuré et testé (templates, délivrabilité, coûts).
- Les documents sont stockés en local par défaut ; prévoir un stockage objet/chiffré selon le niveau d'exigence.
- Les environnements de démo utilisent des données fictives et des options de confort (OTP révélé) à ne pas activer en production.

---

## 14. Références

- [README.md](../README.md) — démarrage rapide.
- [docs/ARCHITECTURE.md](./ARCHITECTURE.md) — architecture & sécurité (synthèse technique).
- [.env.example](../.env.example) — variables d'environnement.
- Swagger UI — `/swagger-ui.html` (runtime backend).
