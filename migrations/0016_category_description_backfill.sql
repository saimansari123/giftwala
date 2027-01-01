-- Fill missing SEO descriptions from the existing editor value or top intro.
UPDATE builder_settings AS s
SET value = json_set(s.value, '$.description', coalesce(
  (SELECT nullif(trim(l.value), '') FROM builder_settings l
   WHERE l.key = 'categoryDescription:' || substr(s.key, 14)),
  nullif(trim(json_extract(s.value, '$.intro')), '')
))
WHERE s.key LIKE 'seo:category:%'
  AND coalesce(trim(json_extract(s.value, '$.description')), '') = ''
  AND coalesce((SELECT nullif(trim(l.value), '') FROM builder_settings l
    WHERE l.key = 'categoryDescription:' || substr(s.key, 14)),
    nullif(trim(json_extract(s.value, '$.intro')), '')) IS NOT NULL;

-- Mirror saved SEO descriptions into missing legacy editor entries.
INSERT INTO builder_settings (key, value)
SELECT 'categoryDescription:' || substr(key, 14), json_extract(value, '$.description')
FROM builder_settings
WHERE key LIKE 'seo:category:%' AND coalesce(trim(json_extract(value, '$.description')), '') <> ''
ON CONFLICT(key) DO UPDATE SET value = excluded.value
WHERE trim(builder_settings.value) = '';
