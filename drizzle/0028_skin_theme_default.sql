-- Gang & Nyx skin recolour (2026-12-26): rename the never-applied
-- default theme so Settings honestly says what is worn. Only rows
-- with no applied theme snapshot (theme_data IS NULL) and the old
-- default name are touched — an explicitly applied Midnight hearts
-- snapshot, and every other setting, is preserved exactly.
UPDATE space_settings SET theme_name = 'Gang & Nyx skin' WHERE theme_data IS NULL AND theme_name = 'Midnight hearts';
