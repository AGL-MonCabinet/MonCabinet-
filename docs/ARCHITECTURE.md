# Architecture Technique & Sécurité — MonCabinet

## 1. Vue d'ensemble

MonCabinet est une plateforme SaaS multi-cabinets conçue pour les cabinets médicaux indépendants et cliniques de proximité (1 à 5 praticiens) à Abidjan, Côte d'Ivoire.

- **Frontend** : React 18, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand, Recharts, Lucide React, PWA (`manifest.webmanifest` + Service Worker sécurisé).
- **Backend** : Java 21 (bytecode), Spring Boot 3.4.5, Spring Security (JWT + Refresh Token rotatif haché SHA-256), Spring Data JPA / Hibernate, OpenPDF, SpringDoc OpenAPI.
- **Base de données** : PostgreSQL 16 avec migrations versionnées Flyway (`V1__init_schema.sql`) et profil `h2` (mode PostgreSQL) pour exécution locale sans démon PostgreSQL.

## 2. Isolation Multi-Tenants (RG15)

Chaque entité métier rattachée à un cabinet possède une colonne non nulle `cabinet_id` indexée et liée par clé étrangère à `cabinet(id)`.

- Le JWT signé contient le `cid` (identifiant du cabinet), `uid`, `roles`, `pid` (`praticienId` éventuel) et `patId` (`patientId` éventuel).
- Les services extraient systématiquement `cabinetId` depuis `AuthenticatedUser` (`SecurityContextHolder`), jamais depuis les paramètres de requête pour les endpoints protégés.
- Les requêtes Spring Data JPA filtrent toutes par `cabinetId` (`findByIdAndCabinetId(...)`), renvoyant `404` si la ressource appartient à un autre cabinet.

## 3. Contrôle d'accès par rôles (RBAC)

| Rôle | Accès principal | Restrictions strictes |
| :--- | :--- | :--- |
| `PATIENT` | Réservation sans compte, suivi de ses RDV, report/annulation, journal d'accès à son dossier | Aucun accès au contenu clinique du dossier médical |
| `SECRETAIRE` | Agenda, création/édition administrative patients, prise de RDV, publication des créneaux & quotas, arrivée patient, rappels SMS | Aucun accès aux diagnostics, antécédents, allergies, ordonnances, paiements ou clôture caisse |
| `CAISSIERE` | Factures, suivi impayés/retards, encaissements (Espèces, Orange Money, MTN MoMo, Wave, Carte), reçus PDF, clôture journalière | Aucun accès aux dossiers médicaux, diagnostics ou modification de RDV |
| `PRATICIEN` | Disponibilités, planning du jour, dossier médical complet, consultations, ordonnances & signature PDF A4 | Chaque consultation/modification du dossier crée une entrée dans `acces_dossier` |
| `RESPONSABLE` | Dashboard non-médical, personnel, praticiens, motifs/tarifs, paramètres, abonnement SaaS, réouverture exceptionnelle de caisse | **N'accède PAS aux dossiers médicaux** s'il ne cumule pas aussi le rôle `PRATICIEN` |

## 4. Règles métier critiques garanties côté serveur

- **Verrouillage concurrentiel des créneaux (RG2)** : `CreneauRepository.findByIdAndCabinetIdForUpdate` utilise un `PESSIMISTIC_WRITE` dans une transaction `@Transactional` pour empêcher tout dépassement de quota lors de réservations simultanées.
- **Unicité RDV jour/praticien/patient (RG4)** : refus (`409 DUPLICATE_SAME_DAY_RDV`) si le patient possède déjà un RDV non annulé le même jour avec le même praticien.
- **Libération à l'annulation/report (RG3)** : l'annulation ou le report recalcule le statut du créneau (`COMPLET` → `OUVERT`).
- **Facturation automatique à l'arrivée** : le passage au statut `ARRIVE` génère automatiquement la facture `EN_ATTENTE` au tarif applicable.
- **Verrouillage de caisse (RG13)** : aucun paiement n'est accepté sur une journée clôturée tant qu'un `RESPONSABLE` n'a pas autorisé la réouverture avec motif.
- **Abonnement SaaS (RG14)** : essai gratuit 30 jours, tarif indicatif 360 000 FCFA/an. En cas d'expiration (`EXPIRE`), `SubscriptionEnforcementFilter` bloque les mutations (`403 SUBSCRIPTION_EXPIRED`, mode lecture seule) sans supprimer les données.

## 5. Sécurité PWA & Hors-ligne

- Le Service Worker (`/sw.js`) met en cache uniquement la coque applicative statique (HTML, JS, CSS, icônes).
- **Aucune route `/api/**`** n'est jamais enregistrée dans le `CacheStorage` public du Service Worker.
- En cas de déconnexion ou changement d'utilisateur, toute file locale d'opération non sensible est immédiatement purgée pour le compte précédent.

## 6. Confidentialité et Loi n° 2013-450 (Côte d'Ivoire)

Les données de santé et données personnelles sont collectées avec consentement explicite (`consentement_donnees`, `consentement_date`), journalisation des accès (`acces_dossier`) et séparation stricte entre données administratives et données cliniques. Les obligations juridiques et formalités auprès de l'ARTCI doivent être validées avec un juriste avant toute mise en production réelle.
