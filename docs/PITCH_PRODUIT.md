# MonCabinet — Pitch produit

## 1. Accroche

**MonCabinet** est une plateforme SaaS de gestion pour cabinets médicaux et cliniques de proximité en Côte d'Ivoire.  
Elle aide les établissements (1 à 5 praticiens) à organiser leurs rendez-vous, leurs patients, leur activité médicale et leur encaissement dans un seul outil simple, sécurisé et accessible sur web/mobile (PWA).

> **Promesse :** « Votre cabinet, mieux organisé. »

---

## 2. Le problème

Les cabinets et cliniques de proximité gèrent encore souvent leur activité avec des outils dispersés (cahiers, WhatsApp, Excel, fichiers papier) :

- **Rendez-vous difficiles à suivre** : doubles réservations, oubli des rappels, files d'attente mal anticipées.
- **Informations patients éclatées** : données administratives et médicales peu centralisées, historiques difficiles à retrouver.
- **Encaissement peu traçable** : factures manuelles, paiements partiels, clôture de caisse imprécise.
- **Faible visibilité de gestion** : le responsable manque d'indicateurs fiables pour piloter l'activité.
- **Risques sur les données sensibles** : accès non maîtrisés aux informations de santé, absence de traçabilité.
- **Mise en place complexe** : les solutions existantes sont souvent trop lourdes ou peu adaptées au contexte local.

---

## 3. La solution MonCabinet

MonCabinet centralise la gestion du cabinet dans une application unique, avec des accès adaptés à chaque rôle.

### Ce que la plateforme permet

- **Prise de rendez-vous en ligne** via un portail cabinet public (`/c/:slug`) et un espace patient.
- **Agenda intelligent** : disponibilités, créneaux, quotas, arrivée patient, annulation/report, rappels SMS.
- **Gestion patients** : fiche administrative, consentement, historique, documents.
- **Dossier médical sécurisé** (accès praticien) : antécédents, allergies, consultations, ordonnances PDF, documents médicaux.
- **Facturation & caisse** : factures automatiques à l'arrivée, paiements (Espèces, Orange Money, MTN MoMo, Wave, Carte), reçus PDF, clôture journalière.
- **Pilotage cabinet** : tableau de bord, personnel, praticiens, motifs/tarifs, abonnement, rapports.
- **Onboarding digital** : inscription du cabinet, dépôt de documents, suivi du dossier, validation par la plateforme.
- **PWA** : installation sur mobile/ordinateur, expérience rapide, coque hors-ligne.

---

## 4. Pour qui

| Cible | Besoin principal |
|---|---|
| **Cabinets médicaux indépendants** | Organiser l'agenda, les patients et les consultations sans complexité. |
| **Cliniques de proximité (1–5 praticiens)** | Coordonner secrétariat, praticiens et caisse avec des rôles clairs. |
| **Secrétaires** | Gérer les RDV, l'accueil et les informations administratives. |
| **Praticiens** | Accéder rapidement au dossier patient et produire ordonnances/documents. |
| **Caissières / gestionnaires** | Encaisser, suivre les impayés et clôturer la caisse proprement. |
| **Responsables d'établissement** | Piloter l'activité et l'équipe sans exposer les données médicales. |
| **Patients** | Prendre rendez-vous et suivre leurs informations depuis leur téléphone. |

**Marché initial ciblé :** Abidjan, Côte d'Ivoire (extension possible à d'autres villes/pays francophones).

---

## 5. Parcours utilisateur (exemple)

1. **Le cabinet s'inscrit** en ligne et dépose son dossier.
2. **La plateforme vérifie** les documents et active le compte.
3. **Le responsable configure** l'équipe, les praticiens, les motifs et les tarifs.
4. **Le patient réserve** un créneau en ligne ou via le secrétariat.
5. **Le secrétariat confirme l'arrivée** ; la facture est générée.
6. **Le praticien consulte** le dossier, enregistre la consultation et émet l'ordonnance.
7. **La caisse encaisse** (Mobile Money/carte/espèces) et édite le reçu.
8. **Le responsable suit** l'activité via le tableau de bord et les rapports.

---

## 6. Différenciants clés

### Adapté au terrain
- Conçu pour les réalités des cabinets de proximité à Abidjan.
- Modes de paiement locaux intégrés : **Orange Money, MTN MoMo, Wave**, espèces, carte.
- Flux SMS/OTP adapté à l'usage mobile.

### Multi-cabinet & multi-rôles
- Architecture **multi-tenant** : plusieurs établissements sur une même plateforme.
- Rôles intégrés : `PATIENT`, `SECRETAIRE`, `CAISSIERE`, `PRATICIEN`, `RESPONSABLE`, `SUPER_ADMIN`.
- Cloisonnement des accès (ex. un responsable non-praticien n'accède pas au dossier médical).

### Sécurité & confiance
- Authentification JWT + refresh token rotatif.
- Isolation stricte des données par cabinet.
- Traçabilité des accès au dossier médical.
- Règles métier critiques appliquées côté serveur (anti double-réservation, contrôle caisse, abonnement).

### Opérationnel dès le premier jour
- PWA installable (mobile/desktop).
- Génération de PDF (ordonnances, reçus).
- Données de démonstration pour prise en main rapide.
- Déploiement simple (Docker Compose) ou exécution locale.

---

## 7. Modèle économique

- **SaaS par abonnement** (par cabinet).
- **Essai gratuit : 30 jours**.
- **Plan indicatif : 360 000 FCFA / an** (paramétrable côté plateforme).
- En cas d'expiration : passage en **mode lecture seule** (pas de perte de données), jusqu'au renouvellement.

Le modèle peut évoluer vers des paliers (taille du cabinet, nombre de praticiens, options SMS, support premium).

---

## 8. État du produit (MVP fonctionnel)

Le produit dispose déjà des briques cœur :

- Portail public + réservation en ligne.
- Espace patient (OTP SMS).
- Espace professionnel complet (agenda, patients, médical, caisse, admin).
- Portail Super Admin (vérification établissements, plans, paiements, support).
- Backend API documenté (Swagger/OpenAPI).
- Base PostgreSQL avec migrations Flyway.
- Tests backend et frontend.

---

## 9. Vision & prochaines étapes (indicatives)

- Renforcement des intégrations SMS/paiement selon partenaires locaux.
- Tableaux de bord avancés et exports comptables.
- Rappels automatisés et notifications enrichies.
- Amélioration continue de l'expérience mobile (PWA).
- Extension géographique progressive.

---

## 10. Message clé

**MonCabinet** transforme la gestion quotidienne des cabinets de proximité en un parcours fluide : du rendez-vous patient à l'encaissement, avec des rôles clairs, des données sécurisées et un outil adapté au contexte ivoirien.