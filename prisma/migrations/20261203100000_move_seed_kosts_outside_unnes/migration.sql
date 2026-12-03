-- Move seeded demo listings whose sample coordinates fell inside the campus.
WITH corrected("slug", "latitude", "longitude") AS (
  VALUES
    ('kost-green-residence', -7.0517::double precision, 110.3903::double precision),
    ('kost-putri-melati', -7.0512::double precision, 110.3903::double precision),
    ('kost-amanda', -7.0509::double precision, 110.3903::double precision),
    ('kost-pak-budi', -7.0540::double precision, 110.3910::double precision),
    ('kost-dahlia', -7.0545::double precision, 110.3925::double precision)
)
UPDATE "Kost" AS kost
SET
  "latitude" = corrected."latitude",
  "longitude" = corrected."longitude"
FROM corrected
WHERE kost."slug" = corrected."slug";

WITH metrics AS (
  SELECT
    distance."id",
    ROUND(
      2 * 6371000 * ASIN(SQRT(
        POWER(SIN(RADIANS(landmark."latitude" - kost."latitude") / 2), 2)
        + COS(RADIANS(kost."latitude"))
        * COS(RADIANS(landmark."latitude"))
        * POWER(SIN(RADIANS(landmark."longitude" - kost."longitude") / 2), 2)
      )) * 1.25
    )::integer AS "distanceMeters"
  FROM "KostDistance" AS distance
  JOIN "Kost" AS kost ON kost."id" = distance."kostId"
  JOIN "CampusLandmark" AS landmark ON landmark."id" = distance."landmarkId"
  WHERE kost."slug" IN (
    'kost-green-residence',
    'kost-putri-melati',
    'kost-amanda',
    'kost-pak-budi',
    'kost-dahlia'
  )
)
UPDATE "KostDistance" AS distance
SET
  "distanceMeters" = metrics."distanceMeters",
  "walkMinutes" = GREATEST(1, ROUND(metrics."distanceMeters" / 75.0)::integer),
  "rideMinutes" = GREATEST(1, ROUND(metrics."distanceMeters" / 350.0)::integer)
FROM metrics
WHERE distance."id" = metrics."id";
