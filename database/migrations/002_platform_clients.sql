CREATE TABLE platform_clients (
  id VARCHAR(43) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  status ENUM('active','suspended','revoked') NOT NULL DEFAULT 'active'
) ENGINE=InnoDB;

CREATE TABLE platform_secrets (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  client_id VARCHAR(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  digest BINARY(32) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (client_id) REFERENCES platform_clients(id)
) ENGINE=InnoDB;

CREATE TABLE platform_client_scopes (
  client_id VARCHAR(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  scope VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  PRIMARY KEY (client_id, scope),
  FOREIGN KEY (client_id) REFERENCES platform_clients(id)
) ENGINE=InnoDB;

CREATE TABLE platform_audit (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  client_id VARCHAR(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  action VARCHAR(32) NOT NULL,
  details JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES platform_clients(id)
) ENGINE=InnoDB;
