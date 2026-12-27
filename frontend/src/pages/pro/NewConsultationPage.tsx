import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Activity, ArrowRight, CheckCircle2, FilePlus2, HeartPulse, Stethoscope } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import type { Consultation, Patient } from '../../types/api';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { toast } from '../../components/ui/Toast';

export function NewConsultationPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientId, setPatientId] = useState(params.get('patientId') ?? '');
  const rdvId = params.get('rdvId');

  const [form, setForm] = useState({
    typeConsultation: 'Consultation générale',
    tensionArterielle: '120/80 mmHg',
    poulsBpm: '74',
    temperatureC: '37.1',
    poidsKg: '70',
    motif: '',
    observations: '',
    examenClinique: '',
    diagnostic: '',
    conduiteATenir: '',
    actesRealises: '',
    notesComplementaires: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<{ content: Patient[] }>('/api/patients?size=100');
        setPatients(res.content);
        if (!patientId && res.content.length > 0) {
          setPatientId(String(res.content[0].id));
        }
      } catch {
        // handled by form validation
      }
    })();
  }, []);

  const submitConsultation = async (andPrescribe: boolean) => {
    if (!patientId || !form.motif.trim()) {
      toast.error('Champs requis', 'Sélectionnez un patient et saisissez le motif.');
      return;
    }
    setSaving(true);
    try {
      const created = await apiFetch<Consultation>(
        `/api/medical/dossiers/patient/${patientId}/consultations`,
        {
          method: 'POST',
          body: JSON.stringify({
            rendezVousId: rdvId ? Number(rdvId) : null,
            typeConsultation: form.typeConsultation,
            tensionArterielle: form.tensionArterielle || null,
            poulsBpm: form.poulsBpm ? Number(form.poulsBpm) : null,
            temperatureC: form.temperatureC || null,
            poidsKg: form.poidsKg || null,
            motif: form.motif,
            observations: form.observations || null,
            examenClinique: form.examenClinique || null,
            diagnostic: form.diagnostic || null,
            conduiteATenir: form.conduiteATenir || null,
            actesRealises: form.actesRealises || null,
            notesComplementaires: form.notesComplementaires || null,
          }),
        }
      );
      toast.success('Consultation enregistrée', 'Le dossier clinique a été mis à jour.');
      if (andPrescribe) {
        navigate(`/pro/ordonnances?patientId=${patientId}&consultationId=${created.id}`);
      } else {
        navigate(`/pro/dossiers/${patientId}`);
      }
    } catch (err) {
      toast.error('Enregistrement impossible', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-light-primary/10 text-light-primary dark:bg-dark-primary/15 dark:text-dark-primary">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
              Nouvelle consultation clinique
            </h1>
            <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
              Saisie structurée des constantes, examen physique, diagnostic et conduite à tenir.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column: Patient & Vitals */}
        <div className="space-y-4">
          <div className="card-surface space-y-4 p-5">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-light-text-muted dark:text-dark-text-muted">
              1. Patient & Cadre
            </h2>
            <Select label="Patient" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
              {patients.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.nomComplet} ({p.telephone})
                </option>
              ))}
            </Select>
            <Select
              label="Type de consultation"
              value={form.typeConsultation}
              onChange={(e) => setForm({ ...form, typeConsultation: e.target.value })}
            >
              <option value="Consultation générale">Consultation générale</option>
              <option value="Suivi chronique">Suivi chronique</option>
              <option value="Consultation spécialisée">Consultation spécialisée</option>
              <option value="Urgence médicale">Urgence médicale</option>
            </Select>
          </div>

          <div className="card-surface space-y-4 p-5">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-light-text-muted dark:text-dark-text-muted">
              <HeartPulse className="h-4 w-4 text-rose-500" /> 2. Constantes vitales
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Tension (mmHg)"
                value={form.tensionArterielle}
                onChange={(e) => setForm({ ...form, tensionArterielle: e.target.value })}
              />
              <Input
                label="Pouls (bpm)"
                type="number"
                value={form.poulsBpm}
                onChange={(e) => setForm({ ...form, poulsBpm: e.target.value })}
              />
              <Input
                label="Température (°C)"
                value={form.temperatureC}
                onChange={(e) => setForm({ ...form, temperatureC: e.target.value })}
              />
              <Input
                label="Poids (kg)"
                value={form.poidsKg}
                onChange={(e) => setForm({ ...form, poidsKg: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Right 2 cols: Clinical notes */}
        <div className="card-surface space-y-4 p-6 lg:col-span-2">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-light-text-muted dark:text-dark-text-muted">
            <Activity className="h-4 w-4 text-light-primary" /> 3. Observation médicale & Conclusion
          </h2>

          <Input
            label="Motif principal de consultation *"
            placeholder="Ex: Céphalées frontales depuis 48h, fièvre modérée..."
            value={form.motif}
            onChange={(e) => setForm({ ...form, motif: e.target.value })}
          />

          <Textarea
            label="Anamnèse & Interrogatoire"
            rows={3}
            placeholder="Histoire de la maladie, traitements pris avant la venue..."
            value={form.observations}
            onChange={(e) => setForm({ ...form, observations: e.target.value })}
          />

          <Textarea
            label="Examen clinique (cardio-pulmonaire, abdominal, ORL...)"
            rows={3}
            placeholder="Auscultation claire, abdomen souple indolore, conjonctives normocolorées..."
            value={form.examenClinique}
            onChange={(e) => setForm({ ...form, examenClinique: e.target.value })}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Diagnostic retenu / Hypothèse"
              placeholder="Ex: Syndrome viral saisonnier / Paludisme simple"
              value={form.diagnostic}
              onChange={(e) => setForm({ ...form, diagnostic: e.target.value })}
            />
            <Input
              label="Actes réalisés au cabinet"
              placeholder="Ex: TDR Paludisme, ECG 12 dérivations..."
              value={form.actesRealises}
              onChange={(e) => setForm({ ...form, actesRealises: e.target.value })}
            />
          </div>

          <Textarea
            label="Conduite à tenir & Recommandations"
            rows={2}
            placeholder="Hydratation, repos 48h, bilan biologique de contrôle..."
            value={form.conduiteATenir}
            onChange={(e) => setForm({ ...form, conduiteATenir: e.target.value })}
          />

          <div className="flex flex-wrap justify-end gap-3 border-t border-light-border pt-4 dark:border-dark-border">
            <Button
              type="button"
              variant="secondary"
              icon={<CheckCircle2 className="h-4 w-4" />}
              loading={saving}
              onClick={() => void submitConsultation(false)}
            >
              Enregistrer & Voir dossier
            </Button>
            <Button
              type="button"
              variant="primary"
              icon={<FilePlus2 className="h-4 w-4" />}
              loading={saving}
              onClick={() => void submitConsultation(true)}
            >
              Enregistrer & Prescrire <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
