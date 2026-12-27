import React, { useMemo, useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import {
  AVATAR_PALETTES,
  AVATAR_VARIANTS,
  type AvatarVariant,
  getDefaultAvatarConfig,
  getPaletteById,
  normalizeAvatarKey,
  useAvatarStore,
} from '../../stores/avatarStore';
import { UserAvatar } from './UserAvatar';
import { Button } from './Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './shadcn/card';
import { toast } from './Toast';

interface AvatarPickerProps {
  userId?: string | number | null;
  userName: string;
  currentPhotoUrl?: string | null;
}

const PROPOSAL_COUNT = 8;

export const AvatarPicker: React.FC<AvatarPickerProps> = ({
  userId,
  userName,
  currentPhotoUrl,
}) => {
  const userKey = normalizeAvatarKey(userId ?? userName) || 'moncabinet-user';
  const savedPref = useAvatarStore((s) => s.preferences[userKey]);
  const setPreference = useAvatarStore((s) => s.setPreference);

  const initial = useMemo(
    () => savedPref ?? getDefaultAvatarConfig(userKey),
    [savedPref, userKey]
  );

  const [variant, setVariant] = useState<AvatarVariant>(initial.variant);
  const [paletteId, setPaletteId] = useState<string>(initial.paletteId);
  const [selectedSeed, setSelectedSeed] = useState<string>(initial.seed);
  const [batch, setBatch] = useState<number>(0);

  const palette = getPaletteById(paletteId);

  const proposals = useMemo(() => {
    return Array.from({ length: PROPOSAL_COUNT }, (_, idx) => {
      if (batch === 0 && idx === 0) return initial.seed;
      return `${userKey}-mc-${variant}-b${batch}-${idx + 1}`;
    });
  }, [userKey, variant, batch, initial.seed]);

  const isDirty =
    variant !== (savedPref?.variant ?? initial.variant) ||
    paletteId !== (savedPref?.paletteId ?? initial.paletteId) ||
    selectedSeed !== (savedPref?.seed ?? initial.seed);

  const handleSave = () => {
    setPreference(userKey, {
      seed: selectedSeed,
      variant,
      paletteId,
    });
    toast.success('Avatar mis à jour', 'Votre avatar abstrait est enregistré sur cet appareil.');
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">Avatar abstrait</CardTitle>
          <CardDescription className="text-xs">
            Choisissez un motif géométrique sans visage.
            {currentPhotoUrl ? ' Votre photo importée reste prioritaire si elle est définie.' : ''}
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            icon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => setBatch((prev) => prev + 1)}
          >
            Autres propositions
          </Button>
          <Button
            type="button"
            size="sm"
            variant="primary"
            disabled={!isDirty && Boolean(savedPref)}
            icon={<Check className="h-3.5 w-3.5" />}
            onClick={handleSave}
          >
            Confirmer
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Preview + Controls */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4 rounded-xl border border-border bg-muted/30 px-4 py-3 sm:min-w-[220px]">
            <UserAvatar
              id={selectedSeed}
              name={userName}
              variant={variant}
              colors={palette.colors}
              size="xl"
              usePreference={false}
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{userName}</p>
              <p className="text-xs text-muted-foreground capitalize">
                Style {AVATAR_VARIANTS.find((v) => v.id === variant)?.label}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">Palette {palette.label}</p>
            </div>
          </div>

          <div className="flex-1 space-y-3">
            <div>
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">Style géométrique</p>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_VARIANTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setVariant(item.id)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      variant === item.id
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">Palette de couleurs</p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_PALETTES.map((p) => {
                  const active = p.id === paletteId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPaletteId(p.id)}
                      aria-label={`Palette ${p.label}`}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors ${
                        active
                          ? 'border-primary bg-muted text-foreground font-medium'
                          : 'border-border bg-background text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      <span className="flex -space-x-1">
                        {p.colors.slice(0, 3).map((hex) => (
                          <span
                            key={hex}
                            className="h-3 w-3 rounded-full ring-1 ring-background"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Proposals Grid */}
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {proposals.map((seed) => {
            const active = selectedSeed === seed;
            return (
              <button
                key={seed}
                type="button"
                onClick={() => setSelectedSeed(seed)}
                aria-label="Sélectionner cet avatar"
                aria-pressed={active}
                className={`group relative flex aspect-square items-center justify-center rounded-xl border p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'border-primary bg-primary/5 ring-1 ring-primary'
                    : 'border-border bg-background hover:border-foreground/30 hover:bg-muted/40'
                }`}
              >
                <UserAvatar
                  id={seed}
                  name={userName}
                  variant={variant}
                  colors={palette.colors}
                  size={44}
                  usePreference={false}
                />
                {active && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
