-- Retain assignments, history and any names customized by the property.
UPDATE "Room" r
SET "name" = mapping.new_name, "version" = r."version" + 1
FROM (VALUES
  ('nour-111', 'Suite Menthe', 'Penthouse Menthe'),
  ('nour-112', 'Chambre Cannelle', 'Penthouse Cannelle')
) AS mapping(id, old_name, new_name)
WHERE r."id" = mapping.id AND r."name" = mapping.old_name
  AND r."propertyId" = 'riad-nour' AND r.zone = 'Terrasse'
  AND EXISTS (SELECT 1 FROM "Property" WHERE id = r."propertyId" AND demo);
