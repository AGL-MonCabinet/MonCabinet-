ALTER TABLE cabinet ADD COLUMN latitude DOUBLE PRECISION;
ALTER TABLE cabinet ADD COLUMN longitude DOUBLE PRECISION;
ALTER TABLE cabinet ADD COLUMN coordonnees_validees BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE cabinet ADD COLUMN profil_publie BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE cabinet
    ADD CONSTRAINT chk_cabinet_latitude_range
        CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90);

ALTER TABLE cabinet
    ADD CONSTRAINT chk_cabinet_longitude_range
        CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180);
