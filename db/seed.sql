-- Seed file: insert test users (passwords are bcrypt hash of "password123")
-- Hash generated with bcrypt, 12 rounds
INSERT INTO users (username, email, password) VALUES
  ('alice',   'alice@example.com',   '$2b$12$LJ3m4ys3Lk0TSwMCPNEPnuZbEAkMkV5SYZ.akBgJsD4E/u0M1nKq6'),
  ('bob',     'bob@example.com',     '$2b$12$LJ3m4ys3Lk0TSwMCPNEPnuZbEAkMkV5SYZ.akBgJsD4E/u0M1nKq6'),
  ('charlie', 'charlie@example.com', '$2b$12$LJ3m4ys3Lk0TSwMCPNEPnuZbEAkMkV5SYZ.akBgJsD4E/u0M1nKq6')
ON CONFLICT DO NOTHING;