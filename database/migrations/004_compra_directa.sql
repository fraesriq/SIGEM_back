-- Las órdenes históricas no representan confirmaciones directas.
ALTER TABLE orden_compra
  ADD COLUMN confirmacion_uuid CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
  ADD COLUMN confirmacion_sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
  ADD UNIQUE KEY uq_oc_confirmacion (empresa_id, confirmacion_uuid);
