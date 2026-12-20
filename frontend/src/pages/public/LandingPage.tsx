import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  FileText,
  FolderHeart,
  MessageSquare,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { toast } from '../../stores/toastStore';
import { ScrollReveal } from '../../components/ui/ScrollReveal';

export const LandingPage: React.FC = () => {
  const [contact, setContact] = useState({ nom: '', email: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [previewTab, setPreviewTab] = useState<'agenda' | 'caisse'>('agenda');

  const submitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiFetch('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify(contact),
      });
      setSentOk(true);
      setContact({ nom: '', email: '', message: '' });
      toast.success('Message transmis', 'Notre équipe à Abidjan vous répondra rapidement.');
    } catch {
      toast.error('Envoi impossible', 'Vérifiez votre connexion et réessayez.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <ScrollReveal className="lg:col-span-6 flex flex-col gap-6">
          <span className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container">
            <span className="w-2 h-2 rounded-full bg-brand-green" />
            <span className="font-label text-label-md">Conçu pour les cabinets médicaux en Côte d&apos;Ivoire</span>
          </span>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Gérez votre cabinet médical simplement.
          </h1>

          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl">
            MonCabinet centralise vos patients, rendez-vous, consultations, ordonnances PDF et opérations de caisse
            dans une seule plateforme sécurisée.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/inscription-cabinet"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity"
            >
              <Building2 className="w-4 h-4" />
              <span>Créer mon cabinet</span>
            </Link>
            <Link
              to="/reserver"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-label text-label-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
            >
              <span>Prendre rendez-vous</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-6 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-brand-green" />
              Essai gratuit 30 jours
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-brand-green" />
              Conformité Loi 2013-450
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-brand-violet" />
              Rappels SMS inclus
            </span>
          </div>
        </ScrollReveal>

        {/* Interactive Stitch Medical Dashboard Preview */}
        <ScrollReveal className="lg:col-span-6" delay={0.1}>
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-card overflow-hidden">
            <div className="px-5 py-3.5 bg-light-surface-container dark:bg-dark-surface-container-high border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-green" />
                <span className="font-label text-label-md">Cabinet Médical Horizon • Cocody</span>
              </div>
              <div className="flex items-center gap-1 bg-light-surface-container-low dark:bg-dark-surface-container p-0.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => setPreviewTab('agenda')}
                  className={`px-2.5 py-1 rounded-md font-label text-label-sm transition-colors ${
                    previewTab === 'agenda'
                      ? 'bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant'
                  }`}
                >
                  File du jour
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('caisse')}
                  className={`px-2.5 py-1 rounded-md font-label text-label-sm transition-colors ${
                    previewTab === 'caisse'
                      ? 'bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant'
                  }`}
                >
                  Recettes
                </button>
              </div>
            </div>

            <div className="p-5 flex flex-col gap-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    RDV du jour
                  </span>
                  <p className="font-headline text-headline-md tabular-nums mt-1">18</p>
                  <span className="font-label text-label-sm text-brand-green">+12 %</span>
                </div>
                <div className="p-3.5 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Salle d&apos;attente
                  </span>
                  <p className="font-headline text-headline-md tabular-nums mt-1 text-light-secondary dark:text-dark-secondary">
                    3
                  </p>
                  <span className="font-label text-label-sm text-light-on-surface-variant">À l&apos;heure</span>
                </div>
                <div className="p-3.5 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Caisse jour
                  </span>
                  <p className="font-headline text-headline-sm tabular-nums mt-1">245 000 F</p>
                  <span className="font-label text-label-sm text-brand-green">Wave · OM</span>
                </div>
              </div>

              {previewTab === 'agenda' ? (
                <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low">
                  {[
                    { time: '09:00', name: 'Kouadio Yao', motif: 'Bilan paludisme', status: 'Terminé', cls: 'bg-light-success-container text-light-on-success-container' },
                    { time: '09:30', name: 'Awa Koné', motif: 'Suivi tensionnel', status: 'Arrivée', cls: 'bg-light-primary-container text-light-on-primary-container' },
                    { time: '10:15', name: 'Mariam Touré', motif: 'Visite pédiatrique', status: 'Planifié', cls: 'bg-light-secondary-container text-light-on-secondary-container' },
                  ].map((row) => (
                    <div key={row.time} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-mono-md tabular-nums">{row.time}</span>
                        <div>
                          <p className="font-title text-title-md">{row.name}</p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {row.motif}
                          </p>
                        </div>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${row.cls}`}>{row.status}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-brand-green" /> Répartition des encaissements
                    </span>
                    <span className="font-mono text-mono-md">340 000 FCFA</span>
                  </div>
                  {[
                    { label: 'Wave Mobile Money', pct: 45, amount: '153 000 FCFA', bar: 'bg-brand-green' },
                    { label: 'Orange Money', pct: 30, amount: '102 000 FCFA', bar: 'bg-brand-violet' },
                    { label: 'Espèces', pct: 25, amount: '85 000 FCFA', bar: 'bg-amber-500' },
                  ].map((m) => (
                    <div key={m.label} className="space-y-1">
                      <div className="flex justify-between text-body-sm">
                        <span>{m.label}</span>
                        <span className="font-mono tabular-nums">{m.amount}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                        <div className={`h-full rounded-full ${m.bar}`} style={{ width: `${m.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Problems vs Solutions */}
      <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-10">
          <ScrollReveal className="max-w-2xl flex flex-col gap-2">
            <h2 className="font-headline text-headline-lg">Fini les cahiers papier et les attentes interminables.</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              MonCabinet répond concrètement aux défis quotidiens des cabinets et cliniques de proximité.
            </p>
          </ScrollReveal>

          <ScrollReveal className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5" delay={0.08}>
            <article className="p-5 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5">
              <CalendarCheck className="w-6 h-6 text-brand-green" />
              <h3 className="font-title text-title-md">Zéro chevauchement</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Créneaux avec quotas maîtrisés et rappels SMS automatiques aux patients.
              </p>
            </article>
            <article className="p-5 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5">
              <FolderHeart className="w-6 h-6 text-brand-green" />
              <h3 className="font-title text-title-md">Dossiers en 1 clic</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Antécédents, allergies et historique accessibles en moins de 3 secondes.
              </p>
            </article>
            <article className="p-5 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5">
              <FileText className="w-6 h-6 text-brand-violet" />
              <h3 className="font-title text-title-md">Ordonnances en PDF</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Prescriptions signées prêtes à imprimer au format A4 ou exporter.
              </p>
            </article>
            <article className="p-5 rounded-xl bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5">
              <Wallet className="w-6 h-6 text-brand-green" />
              <h3 className="font-title text-title-md">Caisse juste le soir</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Suivi des encaissements Espèces, Orange Money, MTN MoMo, Wave et Carte.
              </p>
            </article>
          </ScrollReveal>
        </div>
      </section>

      {/* Core Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 flex flex-col gap-10">
        <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl flex flex-col gap-2">
            <h2 className="font-headline text-headline-lg">Une suite complète pour chaque acteur du cabinet</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Praticiens, secrétaires, caissières et responsables disposent d&apos;accès cloisonnés selon leur rôle.
            </p>
          </div>
          <Link to="/connexion" className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline">
            Accéder à mon espace →
          </Link>
        </ScrollReveal>

        <ScrollReveal className="grid grid-cols-1 md:grid-cols-3 gap-6" delay={0.08}>
          <article className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
            <Activity className="w-6 h-6 text-brand-green" />
            <h3 className="font-headline text-headline-sm">Patients &amp; Rendez-vous</h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Inscription rapide, planning par praticien, marquage d&apos;arrivée et file d&apos;attente en temps réel.
            </p>
          </article>
          <article className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
            <FolderHeart className="w-6 h-6 text-brand-violet" />
            <h3 className="font-headline text-headline-sm">Consultations &amp; Dossiers</h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Constantes vitales, observations, diagnostic, ordonnances numériques et journal d&apos;accès Loi 2013-450.
            </p>
          </article>
          <article className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
            <ShieldCheck className="w-6 h-6 text-brand-green" />
            <h3 className="font-headline text-headline-sm">Facturation &amp; Sécurité</h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Facturation automatique à l&apos;arrivée, clôture de journée avec comptage et isolation stricte multi-cabinets.
            </p>
          </article>
        </ScrollReveal>
      </section>

      {/* How it works + Pricing */}
      <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <ScrollReveal className="lg:col-span-7 flex flex-col gap-6">
            <h2 className="font-headline text-headline-lg">Démarrez en 3 étapes simples</h2>
            <div className="flex flex-col gap-5">
              {[
                { n: 1, title: 'Créez votre compte et déposez vos justificatifs', desc: 'Renseignez les informations légales du cabinet et téléversez vos pièces administratives.' },
                { n: 2, title: 'Validation administrative sécurisée', desc: 'Suivez l’avancement de votre dossier en temps réel depuis votre espace de suivi.' },
                { n: 3, title: 'Configurez votre équipe et vos tarifs', desc: 'Invitez vos praticiens, secrétaires et caissières et ouvrez vos premiers créneaux.' },
              ].map((s) => (
                <div key={s.n} className="flex items-start gap-4">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-label text-label-md shrink-0 text-white ${
                      s.n === 3 ? 'bg-light-secondary dark:bg-dark-secondary' : 'bg-light-primary dark:bg-dark-primary'
                    }`}
                  >
                    {s.n}
                  </span>
                  <div>
                    <h3 className="font-title text-title-md">{s.title}</h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {s.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>

          <ScrollReveal className="lg:col-span-5" delay={0.1}>
          <article className="p-8 rounded-2xl bg-light-surface dark:bg-dark-surface-container border-2 border-brand-green flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <span className="font-headline text-headline-sm">Abonnement Cabinet</span>
              <span className="px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md">
                30 jours offerts
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-display-lg tabular-nums">30 000 FCFA</span>
              <span className="font-body text-body-md text-light-on-surface-variant">/ mois</span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Facturation annuelle (360 000 FCFA/an) • De 1 à 5 praticiens, patients illimités, rappels SMS inclus.
            </p>
            <Link
              to="/inscription-cabinet"
              className="w-full py-3 rounded-lg bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-center font-label text-label-lg hover:opacity-90"
            >
              Démarrer l&apos;essai gratuit
            </Link>
          </article>
          </ScrollReveal>
        </div>
      </section>

      {/* FAQ & Contact */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <ScrollReveal className="lg:col-span-7 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md">Questions fréquentes</h2>
          <div className="flex flex-col gap-3">
            <details
              open
              className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <summary className="font-title text-title-md cursor-pointer">
                Quels documents faut-il pour valider un cabinet en Côte d&apos;Ivoire ?
              </summary>
              <p className="pt-2 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                L&apos;arrêté ministériel d&apos;ouverture, l&apos;attestation de conformité ou l&apos;accord de principe,
                la CNI du promoteur et les pièces juridiques (RCCM/DFE) pour les sociétés.
              </p>
            </details>
            <details className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <summary className="font-title text-title-md cursor-pointer">
                Les données médicales sont-elles accessibles au secrétariat ?
              </summary>
              <p className="pt-2 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Non. Seuls les praticiens accèdent aux dossiers médicaux, et chaque consultation du dossier est
                journalisée conformément à la loi n° 2013-450.
              </p>
            </details>
          </div>
        </ScrollReveal>

        <ScrollReveal className="lg:col-span-5" delay={0.1}>
        <div className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
          <h2 className="font-headline text-headline-sm">Contacter l&apos;équipe MonCabinet</h2>
          <form className="flex flex-col gap-3" onSubmit={submitContact}>
            <input
              type="text"
              required
              value={contact.nom}
              onChange={(e) => setContact({ ...contact, nom: e.target.value })}
              placeholder="Votre nom ou clinique"
              className="px-3.5 py-2.5 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
            />
            <input
              type="email"
              required
              value={contact.email}
              onChange={(e) => setContact({ ...contact, email: e.target.value })}
              placeholder="Email professionnel"
              className="px-3.5 py-2.5 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
            />
            <textarea
              rows={3}
              required
              value={contact.message}
              onChange={(e) => setContact({ ...contact, message: e.target.value })}
              placeholder="Votre message..."
              className="px-3.5 py-2.5 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2.5 rounded-lg bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60"
            >
              {sending ? 'Envoi...' : 'Envoyer le message'}
            </button>
            {sentOk && (
              <p className="font-body text-body-sm text-light-primary dark:text-dark-primary">
                Message transmis. Notre équipe à Abidjan vous répondra rapidement.
              </p>
            )}
          </form>
        </div>
        </ScrollReveal>
      </section>
    </div>
  );
};
