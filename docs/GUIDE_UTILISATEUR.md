# Guide utilisateur MonCabinet

Ce guide explique comment utiliser MonCabinet selon votre rôle.

- **URL application (local)** : `http://localhost:5173`
- **Connexion personnel cabinet** : `/connexion`
- **Accès patient (OTP SMS)** : `/espace-patient-acces`
- **Portail public d'un cabinet** : `/c/<slug-du-cabinet>`

> Les captures d'écran ne sont pas incluses dans ce guide. Les noms de menus peuvent légèrement varier selon les droits de votre compte.

---

## 1. Rôles et accès

| Rôle | Usage principal | Accès |
|---|---|---|
| **Patient** | Prendre/consulter ses rendez-vous, voir son espace | `/patient` |
| **Secrétaire** | Agenda, patients (administratif), RDV, arrivées, SMS | `/pro` |
| **Praticien** | Consultations, dossier médical, ordonnances, documents | `/pro` |
| **Caissière** | Facturation, encaissements, clôture de caisse | `/pro` |
| **Responsable** | Pilotage, équipe, tarifs, paramètres, abonnement | `/pro` |
| **Super Admin** | Validation établissements et administration plateforme | `/super-admin` |

Un même compte peut cumuler plusieurs rôles (ex. Praticien + Responsable).

---

## 2. Connexion & sécurité

### 2.1 Connexion personnel (secrétaire, praticien, caissière, responsable)
1. Ouvrir `/connexion`.
2. Saisir votre **email** et votre **mot de passe**.
3. Cliquer sur **Se connecter**.

### 2.2 Connexion patient (OTP SMS)
1. Ouvrir `/espace-patient-acces` (ou passer par la prise de rendez-vous).
2. Saisir votre numéro de téléphone.
3. Recevoir le code SMS (OTP) et le saisir.
4. Accéder à votre espace patient.

### 2.3 Mot de passe oublié
1. Sur l'écran de connexion, cliquer sur **Mot de passe oublié**.
2. Saisir votre email.
3. Suivre les instructions reçues pour réinitialiser le mot de passe.

### 2.4 Bonnes pratiques
- Ne partagez jamais vos identifiants.
- Déconnectez-vous sur un poste partagé.
- Vérifiez que vous êtes sur le bon cabinet/compte avant toute action.
- Le responsable ne doit pas utiliser un compte médical s'il n'a pas le rôle Praticien.

---

## 3. Guide Patient

### 3.1 Prendre un rendez-vous
1. Ouvrir le portail du cabinet (`/c/<slug>`) ou la page de réservation.
2. Choisir le **praticien**, le **motif** et un **créneau disponible**.
3. Renseigner vos informations (nom, téléphone, etc.).
4. Valider le code SMS si demandé.
5. Confirmer la réservation. Un message de confirmation est affiché.

### 3.2 Consulter mes rendez-vous
1. Se connecter à l'espace patient.
2. Ouvrir **Mes rendez-vous**.
3. Consulter les détails (date, heure, praticien, statut).

### 3.3 Annuler ou reporter (si disponible)
1. Ouvrir le rendez-vous concerné.
2. Choisir **Annuler** ou **Reporter**.
3. Confirmer l'action.

### 3.4 Consulter mon dossier / documents
- Menu **Dossier médical** : informations disponibles côté patient.
- Menu **Documents / Ordonnances** : consulter ou télécharger les documents autorisés.

### 3.5 Gérer mon profil
- Menu **Profil / Paramètres** : mettre à jour vos informations personnelles et préférences (ex. rappel SMS).

---

## 4. Guide Secrétaire

### 4.1 Gérer l'agenda
1. Aller dans **Agenda**.
2. Sélectionner le praticien et la date.
3. Créer/consulter les disponibilités et **générer les créneaux**.

### 4.2 Créer un rendez-vous
1. Depuis l'agenda, cliquer sur **Nouveau rendez-vous**.
2. Sélectionner le patient (ou créer sa fiche administrative).
3. Choisir praticien, motif, créneau/date-heure.
4. Enregistrer.

### 4.3 Accueillir un patient (arrivée)
1. Ouvrir le rendez-vous du jour.
2. Cliquer sur **Arrivée**.
3. La facture peut être générée automatiquement selon le paramétrage métier.

### 4.4 Envoyer un rappel SMS
1. Ouvrir le rendez-vous.
2. Cliquer sur **Rappel SMS**.
3. Vérifier le statut d'envoi dans les retours/logs si disponible.

### 4.5 Gérer les fiches patients (administratif)
- Créer/modifier les informations administratives (identité, contact, assurance, consentement).
- **Important :** la secrétaire n'a pas accès au contenu médical (diagnostics, antécédents cliniques détaillés, ordonnances).

---

## 5. Guide Praticien

### 5.1 Consulter mon planning
1. Ouvrir **Agenda**.
2. Filtrer par date pour voir les rendez-vous du jour.

### 5.2 Ouvrir un dossier patient
1. Aller dans **Patients** ou **Dossiers**.
2. Rechercher le patient.
3. Ouvrir son dossier médical.

### 5.3 Enregistrer une consultation
1. Ouvrir le dossier patient.
2. Cliquer sur **Nouvelle consultation**.
3. Saisir les informations cliniques (motif, notes, diagnostic, etc.).
4. Enregistrer.

### 5.4 Créer et signer une ordonnance
1. Depuis le dossier/consultation, créer une **Ordonnance**.
2. Ajouter les lignes de prescription.
3. Enregistrer puis **Signer**.
4. Générer/télécharger le **PDF** si nécessaire.

### 5.5 Ajouter un document médical
1. Ouvrir le dossier patient.
2. Aller dans **Documents médicaux**.
3. Importer le fichier (ou ajouter les métadonnées).
4. Vérifier la catégorie et enregistrer.

> Les accès/modifications au dossier médical sont tracés pour la confidentialité.

---

## 6. Guide Caissière

### 6.1 Consulter les factures
1. Ouvrir **Facturation**.
2. Filtrer par date/statut (en attente, payée, en retard).
3. Ouvrir une facture pour voir le détail.

### 6.2 Encaisser un paiement
1. Ouvrir la facture concernée.
2. Cliquer sur **Encaisser / Paiement**.
3. Choisir le mode de paiement : **Espèces, Orange Money, MTN MoMo, Wave, Carte bancaire**.
4. Saisir le montant et valider.
5. Télécharger/imprimer le **reçu PDF**.

### 6.3 Suivre le journal de caisse
- Menu **Journal de caisse** : consulter les paiements de la journée/période.

### 6.4 Clôturer la caisse
1. Ouvrir **Clôture de caisse**.
2. Vérifier les totaux.
3. Confirmer la clôture de la journée.

**Important :** une journée clôturée ne peut plus recevoir de paiements sauf réouverture autorisée par un Responsable.

---

## 7. Guide Responsable

### 7.1 Piloter l'activité
- Ouvrir **Dashboard** pour consulter les indicateurs non-médicaux (activité, RDV, facturation, etc.).

### 7.2 Gérer l'équipe
- **Personnel** : créer/modifier les comptes staff, activer/désactiver.
- **Médecins / Praticiens** : gérer les profils praticiens.
- **Rôles & permissions** : vérifier les habilitations.

### 7.3 Configurer le cabinet
- **Services / Motifs** : créer les motifs de consultation, durées, tarifs.
- **Tarifs** : gérer les actes et prix.
- **Paramètres cabinet** : informations de l'établissement.

### 7.4 Gérer l'abonnement
- Consulter le statut (essai, actif, expiré).
- Lancer un renouvellement selon les modalités de la plateforme.

### 7.5 Réouvrir une caisse (exception)
1. Ouvrir la clôture concernée.
2. Cliquer sur **Réouvrir**.
3. Saisir le **motif** de réouverture.
4. Confirmer.

> Le Responsable n'a pas accès aux dossiers médicaux s'il ne possède pas aussi le rôle Praticien.

---

## 8. Guide Super Admin (plateforme)

### 8.1 Vérifier un établissement
1. Ouvrir **Vérifications / Établissements**.
2. Consulter le dossier et les documents déposés.
3. Valider, demander un complément, rejeter ou suspendre selon le cas.

### 8.2 Gérer la plateforme
- **Utilisateurs** : activer/désactiver des comptes.
- **Plans/abonnements** : gérer les offres.
- **Paiements** : suivre les paiements plateforme.
- **Stats / Support** : consulter les indicateurs et traiter les tickets.

---

## 9. Dépannage rapide

| Problème | Que faire |
|---|---|
| Impossible de se connecter | Vérifier email/mot de passe, puis utiliser « Mot de passe oublié ». |
| Code OTP non reçu | Vérifier le numéro, attendre quelques instants, renvoyer le code ; contacter le cabinet. |
| Page « Accès non autorisé » | Votre rôle ne permet pas cette action. Demander au Responsable. |
| Créneau indisponible | Le créneau a été pris entre-temps. Choisir un autre créneau. |
| Paiement refusé sur journée clôturée | Demander à un Responsable la réouverture de caisse avec motif. |
| Erreur abonnement expiré | Le Responsable doit renouveler l'abonnement (mode lecture seule). |
| Document non téléchargeable | Vérifier vos droits d'accès ou réessayer après reconnexion. |

---

## 10. Glossaire

- **PWA** : application web installable sur téléphone/ordinateur.
- **OTP** : code à usage unique reçu par SMS.
- **RBAC** : gestion des accès par rôles.
- **Créneau** : plage horaire réservable.
- **Clôture de caisse** : verrouillage des encaissements d'une journée.
- **Mode lecture seule** : consultation possible, modifications bloquées (ex. abonnement expiré).