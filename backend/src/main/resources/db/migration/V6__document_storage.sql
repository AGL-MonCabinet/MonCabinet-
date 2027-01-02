ALTER TABLE cabinet_document ADD COLUMN storage_key VARCHAR(255);
ALTER TABLE cabinet_document ADD COLUMN content_type VARCHAR(100);
ALTER TABLE cabinet_document ADD COLUMN taille_octets BIGINT;

ALTER TABLE document_medical ADD COLUMN storage_key VARCHAR(255);
ALTER TABLE document_medical ADD COLUMN content_type VARCHAR(100);
ALTER TABLE document_medical ADD COLUMN taille_octets BIGINT;

ALTER TABLE cabinet_dossier ADD COLUMN jeton_suivi_hash VARCHAR(64);
