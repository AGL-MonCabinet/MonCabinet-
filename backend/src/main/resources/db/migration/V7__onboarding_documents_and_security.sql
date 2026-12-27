ALTER TABLE cabinet_document
    ADD COLUMN storage_path VARCHAR(500);

ALTER TABLE cabinet_document
    ADD COLUMN content_type VARCHAR(100);

ALTER TABLE cabinet_document
    ADD COLUMN taille_octets BIGINT;

ALTER TABLE cabinet_dossier
    ADD COLUMN numero_ordre VARCHAR(80);

ALTER TABLE cabinet_dossier
    ADD COLUMN cgu_acceptees BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE cabinet_dossier
    ADD COLUMN cgu_acceptees_le TIMESTAMP WITH TIME ZONE;

ALTER TABLE cabinet_dossier
    ADD COLUMN activation_token VARCHAR(120);
