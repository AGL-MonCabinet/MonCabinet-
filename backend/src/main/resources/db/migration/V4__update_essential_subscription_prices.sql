ALTER TABLE abonnement
    ALTER COLUMN tarif_annuel_fcfa SET DEFAULT 350000;

UPDATE subscription_plan
SET tarif_mensuel_fcfa = 30000,
    tarif_annuel_fcfa = 350000,
    updated_at = CURRENT_TIMESTAMP
WHERE code = 'ESSENTIEL';
