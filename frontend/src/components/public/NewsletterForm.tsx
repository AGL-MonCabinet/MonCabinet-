import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import StatusMark from '../ui/StatusMark';

type NewsletterResponse = {
  message: string;
  subscribed: boolean;
};

export const NewsletterForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showUnsubscribe, setShowUnsubscribe] = useState(false);
  const [unsubscribeEmail, setUnsubscribeEmail] = useState('');
  const [unsubscribeLoading, setUnsubscribeLoading] = useState(false);

  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Saisissez une adresse e-mail valide.');
      return;
    }
    if (!consent) {
      setError('Acceptez la réception des actualités avant de vous inscrire.');
      return;
    }

    setLoading(true);
    try {
      const response = await apiFetch<NewsletterResponse>('/api/public/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email, consentement: consent, website: '' }),
      });
      setSuccess(response.message);
      setEmail('');
      setConsent(false);
    } catch (requestError) {
      setError((requestError as { message?: string }).message || "Impossible d'effectuer l'inscription.");
    } finally {
      setLoading(false);
    }
  };

  const unsubscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(unsubscribeEmail)) {
      setError('Saisissez une adresse e-mail valide pour la désinscription.');
      return;
    }

    setUnsubscribeLoading(true);
    try {
      const response = await apiFetch<NewsletterResponse>('/api/public/newsletter/unsubscribe', {
        method: 'POST',
        body: JSON.stringify({ email: unsubscribeEmail }),
      });
      setSuccess(response.message);
      setUnsubscribeEmail('');
    } catch (requestError) {
      setError((requestError as { message?: string }).message || 'Impossible de confirmer la désinscription.');
    } finally {
      setUnsubscribeLoading(false);
    }
  };

  return (
    <div className="w-full">
      <h2 className="font-headline text-headline-sm">Restez informé des évolutions de MonCabinet</h2>
      <p className="mt-2 max-w-xl font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Recevez nos actualités, conseils pratiques et nouveautés pour accompagner la transformation numérique de votre établissement.
      </p>

      <form onSubmit={subscribe} noValidate className="mt-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="footer-newsletter-email">Adresse e-mail</label>
          <input
            id="footer-newsletter-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Votre adresse e-mail professionnelle"
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-light-outline bg-light-surface px-4 font-body text-body-sm outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary/15 dark:border-dark-outline dark:bg-dark-surface-container dark:focus:border-dark-primary"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-light-primary px-5 font-label text-label-md text-white transition-colors hover:bg-[#156265] disabled:cursor-not-allowed disabled:opacity-70 dark:bg-dark-primary dark:text-dark-on-primary"
          >
            {loading ? <StatusMark status="running" size={20} label="Inscription" color="#ffffff" /> : "M'inscrire"}
          </button>
        </div>
        <label className="mt-3 flex items-start gap-2 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 h-4 w-4 rounded accent-light-primary" />
          J&apos;accepte de recevoir les actualités de MonCabinet. Désinscription possible à tout moment.
        </label>
      </form>

      <button type="button" onClick={() => setShowUnsubscribe((current) => !current)} className="mt-3 font-label text-label-xs text-light-on-surface-variant underline underline-offset-4 hover:text-light-primary dark:text-dark-on-surface-variant dark:hover:text-dark-primary">
        Se désinscrire
      </button>
      {showUnsubscribe ? (
        <form onSubmit={unsubscribe} noValidate className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="footer-unsubscribe-email">E-mail de désinscription</label>
          <input
            id="footer-unsubscribe-email"
            type="email"
            value={unsubscribeEmail}
            onChange={(event) => setUnsubscribeEmail(event.target.value)}
            placeholder="E-mail à désinscrire"
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-light-outline bg-light-surface px-4 font-body text-body-sm outline-none dark:border-dark-outline dark:bg-dark-surface-container"
          />
          <button type="submit" disabled={unsubscribeLoading} className="min-h-11 rounded-xl border border-light-outline px-4 font-label text-label-sm transition-colors hover:bg-light-surface-container-high dark:border-dark-outline dark:hover:bg-dark-surface-container-high">
            {unsubscribeLoading ? 'Traitement…' : 'Confirmer'}
          </button>
        </form>
      ) : null}
      {error ? <p className="mt-3 font-body text-body-xs text-red-600" role="alert">{error}</p> : null}
      {success ? <p className="mt-3 flex items-center gap-2 font-body text-body-sm text-brand-green" role="status"><Check className="h-4 w-4" />{success}</p> : null}
    </div>
  );
};
