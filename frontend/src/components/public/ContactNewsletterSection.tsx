import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Clock3, Mail, Phone, Send } from 'lucide-react';
import StatusMark from '../ui/StatusMark';

type ContactValues = {
  etablissementNom: string;
  responsableNom: string;
  email: string;
  telephone: string;
  typeEtablissement: string;
  objet: string;
  message: string;
  consentement: boolean;
  website: string;
};

type ContactConfirmation = {
  reference: string;
  message: string;
};

const initialContact: ContactValues = {
  etablissementNom: '',
  responsableNom: '',
  email: '',
  telephone: '',
  typeEtablissement: '',
  objet: '',
  message: '',
  consentement: false,
  website: '',
};

const fieldClass =
  'mt-2 w-full rounded-lg border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-sm text-light-on-surface outline-none transition-colors focus:border-light-primary focus:ring-2 focus:ring-light-primary/15 dark:border-dark-outline-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface dark:focus:border-dark-primary';

const establishmentTypes = [
  'Cabinet médical',
  'Clinique',
  'Centre de santé',
  'Polyclinique',
  'Structure de soins',
];

const contactSubjects = [
  "Inscription d'un établissement",
  'Demande de démonstration',
  'Informations sur les abonnements',
  'Partenariat',
  'Assistance technique',
  'Autre demande',
];

const errorClass = 'mt-1 block font-body text-body-xs text-red-600 dark:text-red-400';

export const ContactNewsletterSection: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const canRevealOnScroll = typeof window !== 'undefined' && 'IntersectionObserver' in window && !reduceMotion;
  const [contact, setContact] = useState<ContactValues>(initialContact);
  const [contactErrors, setContactErrors] = useState<Record<string, string>>({});
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSuccess, setContactSuccess] = useState<ContactConfirmation | null>(null);

  const validateContact = () => {
    const errors: Record<string, string> = {};
    if (!contact.etablissementNom.trim()) {
      errors.etablissementNom = "Indiquez le nom de l'établissement.";
    }
    if (!contact.responsableNom.trim()) {
      errors.responsableNom = 'Indiquez le nom du responsable.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) {
      errors.email = 'Saisissez une adresse e-mail professionnelle valide.';
    }
    if (!/^[+\d][\d\s().-]{7,39}$/.test(contact.telephone)) {
      errors.telephone = 'Saisissez un numéro de téléphone valide.';
    }
    if (!contact.typeEtablissement) {
      errors.typeEtablissement = "Sélectionnez le type d'établissement.";
    }
    if (!contact.objet) errors.objet = 'Sélectionnez un objet de demande.';
    if (contact.message.trim().length < 20) {
      errors.message = 'Votre message doit contenir au moins 20 caractères.';
    }
    if (!contact.consentement) {
      errors.consentement = 'Votre consentement est nécessaire pour traiter votre demande.';
    }
    return errors;
  };

  const updateContact = <K extends keyof ContactValues,>(field: K, value: ContactValues[K]) => {
    setContact((current) => ({ ...current, [field]: value }));
    setContactErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const submitContact = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors = validateContact();
    setContactErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setContactLoading(true);
    await new Promise((resolve) => window.setTimeout(resolve, 650));
    setContactSuccess({
      reference: `SIM-${Date.now().toString(36).toUpperCase()}`,
      message: "Simulation terminée : votre demande n'a pas été transmise à l'équipe MonCabinet.",
    });
    setContact(initialContact);
    setContactLoading(false);
  };

  return (
    <motion.section
      aria-labelledby="contact-newsletter-heading"
      className="border-y border-light-outline-variant bg-light-surface py-16 dark:border-dark-outline-variant dark:bg-dark-surface lg:py-24"
      data-scroll-reveal=""
      initial={canRevealOnScroll ? { opacity: 0, y: 16 } : false}
      whileInView={canRevealOnScroll ? { opacity: 1, y: 0 } : undefined}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: canRevealOnScroll ? 0.55 : 0, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <span className="inline-flex rounded-full bg-light-primary-container px-3 py-1.5 font-label text-label-sm text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
              Contact & accompagnement
            </span>
            <h2 id="contact-newsletter-heading" className="mt-5 font-headline text-headline-lg">
              Parlons du quotidien de votre établissement.
            </h2>
            <p className="mt-4 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Échangez avec une équipe qui comprend les contraintes des cabinets médicaux et des cliniques. Nous vous
              aidons à choisir le bon déploiement, organiser votre équipe et démarrer sereinement.
            </p>

            <div className="mt-8 divide-y divide-light-outline-variant border-y border-light-outline-variant dark:divide-dark-outline-variant dark:border-dark-outline-variant">
              <a href="mailto:contact@moncabinet.ci" className="flex items-center gap-3 py-4 font-body text-body-sm transition-colors hover:text-light-primary dark:hover:text-dark-primary">
                <Mail className="h-5 w-5 shrink-0" aria-hidden="true" />
                contact@moncabinet.ci
              </a>
              <a href="tel:+2252722443311" className="flex items-center gap-3 py-4 font-body text-body-sm transition-colors hover:text-light-primary dark:hover:text-dark-primary">
                <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
                +225 27 22 44 33 11
              </a>
              <div className="flex items-start gap-3 py-4 font-body text-body-sm">
                <Clock3 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Du lundi au vendredi<br /><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">08h00–18h00, heure d&apos;Abidjan</span></span>
              </div>
            </div>

          </div>

          <div className="lg:col-span-7">
            <div className="mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface-container-low shadow-card dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
              {contactSuccess ? (
                <motion.div
                  role="status"
                  aria-live="polite"
                  className="flex min-h-[380px] flex-col items-center justify-center px-6 py-10 text-center sm:px-8"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: reduceMotion ? 0 : 0.35 }}
                >
                  <span className="grid h-16 w-16 place-items-center rounded-xl bg-brand-green/10">
                    <StatusMark status="done" size={56} strokeWidth={2} doneColor="#22c55e" />
                  </span>
                  <h3 className="mt-5 font-headline text-headline-sm">Aperçu : message validé</h3>
                  <p className="mt-2 max-w-sm font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {contactSuccess.message}
                  </p>
                  <p className="mt-4 rounded-lg bg-light-surface-container px-4 py-2 font-mono text-label-sm dark:bg-dark-surface-container">
                    Référence de simulation : {contactSuccess.reference}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSuccess(null);
                      setContact(initialContact);
                      setContactErrors({});
                    }}
                    className="mt-6 font-label text-label-sm text-light-primary hover:underline dark:text-dark-primary"
                  >
                    Envoyer une autre demande
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={submitContact} noValidate className="flex flex-col p-5 sm:p-6">
                  <div>
                    <h3 className="font-headline text-headline-sm">Votre demande</h3>
                    <p className="mt-1 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Renseignez vos coordonnées et le sujet de votre demande.
                    </p>
                    <p className="mt-2 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Mode simulation : aucune requête réseau ne sera envoyée.
                    </p>
                  </div>

                  <div className="mt-5">
                    <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                      <label className="font-label text-label-sm">
                        Nom de l&apos;établissement
                        <input
                          required
                          autoComplete="organization"
                          className={fieldClass}
                          value={contact.etablissementNom}
                          onChange={(event) => updateContact('etablissementNom', event.target.value)}
                          aria-invalid={Boolean(contactErrors.etablissementNom)}
                        />
                        {contactErrors.etablissementNom ? <span className={errorClass}>{contactErrors.etablissementNom}</span> : null}
                      </label>
                      <label className="font-label text-label-sm">
                        Type d&apos;établissement
                        <select
                          required
                          className={fieldClass}
                          value={contact.typeEtablissement}
                          onChange={(event) => updateContact('typeEtablissement', event.target.value)}
                          aria-invalid={Boolean(contactErrors.typeEtablissement)}
                        >
                          <option value="">Sélectionner</option>
                          {establishmentTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                        </select>
                        {contactErrors.typeEtablissement ? <span className={errorClass}>{contactErrors.typeEtablissement}</span> : null}
                      </label>
                      <label className="font-label text-label-sm">
                        Nom et prénom du responsable
                        <input
                          required
                          autoComplete="name"
                          className={fieldClass}
                          value={contact.responsableNom}
                          onChange={(event) => updateContact('responsableNom', event.target.value)}
                          aria-invalid={Boolean(contactErrors.responsableNom)}
                        />
                        {contactErrors.responsableNom ? <span className={errorClass}>{contactErrors.responsableNom}</span> : null}
                      </label>
                      <label className="font-label text-label-sm">
                        Adresse e-mail professionnelle
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          className={fieldClass}
                          value={contact.email}
                          onChange={(event) => updateContact('email', event.target.value)}
                          aria-invalid={Boolean(contactErrors.email)}
                        />
                        {contactErrors.email ? <span className={errorClass}>{contactErrors.email}</span> : null}
                      </label>
                      <label className="font-label text-label-sm">
                        Numéro de téléphone
                        <input
                          type="tel"
                          required
                          autoComplete="tel"
                          className={fieldClass}
                          value={contact.telephone}
                          onChange={(event) => updateContact('telephone', event.target.value)}
                          aria-invalid={Boolean(contactErrors.telephone)}
                        />
                        {contactErrors.telephone ? <span className={errorClass}>{contactErrors.telephone}</span> : null}
                      </label>
                      <label className="font-label text-label-sm">
                        Objet de la demande
                        <select
                          required
                          className={fieldClass}
                          value={contact.objet}
                          onChange={(event) => updateContact('objet', event.target.value)}
                          aria-invalid={Boolean(contactErrors.objet)}
                        >
                          <option value="">Sélectionner</option>
                          {contactSubjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
                        </select>
                        {contactErrors.objet ? <span className={errorClass}>{contactErrors.objet}</span> : null}
                      </label>
                      <label className="font-label text-label-sm sm:col-span-2">
                        Message
                        <textarea
                          required
                          rows={4}
                          maxLength={3000}
                          className={`${fieldClass} resize-y`}
                          value={contact.message}
                          onChange={(event) => updateContact('message', event.target.value)}
                          aria-invalid={Boolean(contactErrors.message)}
                          aria-describedby="contact-message-count"
                        />
                        <span id="contact-message-count" className="mt-1 flex justify-between font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <span>{contactErrors.message ?? '20 caractères minimum.'}</span>
                          <span>{contact.message.length}/3000</span>
                        </span>
                      </label>
                    </div>

                    <label className="mt-4 flex items-start gap-3 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <input
                        type="checkbox"
                        required
                        checked={contact.consentement}
                        onChange={(event) => updateContact('consentement', event.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 border-light-outline accent-light-primary"
                        aria-invalid={Boolean(contactErrors.consentement)}
                      />
                      J&apos;accepte que MonCabinet utilise ces informations pour répondre à ma demande.
                    </label>
                    {contactErrors.consentement ? <p className={errorClass}>{contactErrors.consentement}</p> : null}
                  </div>

                  <div className="hidden" aria-hidden="true">
                    <input
                      tabIndex={-1}
                      autoComplete="off"
                      value={contact.website}
                      onChange={(event) => updateContact('website', event.target.value)}
                    />
                  </div>

                  <div className="mt-6">
                    <button
                      type="submit"
                      disabled={contactLoading}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-light-primary px-5 py-2.5 font-label text-label-md text-light-on-primary transition-colors hover:bg-[#156265] disabled:cursor-not-allowed disabled:opacity-70 dark:bg-dark-primary dark:text-dark-on-primary dark:hover:opacity-90"
                    >
                      {contactLoading ? (
                        <StatusMark status="running" size={20} label="Simulation en cours" color="#ffffff" />
                      ) : (
                        <>
                          <Send className="h-4 w-4" aria-hidden="true" />
                          Simuler l&apos;envoi
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
