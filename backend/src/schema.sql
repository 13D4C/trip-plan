CREATE TABLE IF NOT EXISTS trip (
    id integer PRIMARY KEY CHECK (id = 1),
    title text NOT NULL,
    destination text NOT NULL
);
ALTER TABLE trip ADD COLUMN IF NOT EXISTS banner bytea;
ALTER TABLE trip ADD COLUMN IF NOT EXISTS banner_revision bigint NOT NULL DEFAULT 0;
ALTER TABLE trip ADD COLUMN IF NOT EXISTS banner_x smallint CHECK (banner_x BETWEEN 0 AND 100);
ALTER TABLE trip ADD COLUMN IF NOT EXISTS banner_y smallint CHECK (banner_y BETWEEN 0 AND 100);
CREATE TABLE IF NOT EXISTS trip_days (
    day integer PRIMARY KEY CHECK (day BETWEEN 1 AND 3),
    hotel text NOT NULL,
    hotel_url text NOT NULL,
    breakfast boolean NOT NULL,
    lunch boolean NOT NULL,
    dinner boolean NOT NULL
);
CREATE TABLE IF NOT EXISTS activities (
    id serial PRIMARY KEY,
    day integer NOT NULL REFERENCES trip_days(day),
    title text NOT NULL,
    place text NOT NULL,
    start_time time NOT NULL,
    end_time time NOT NULL CHECK (end_time >= start_time),
    category text NOT NULL,
    url text NOT NULL,
    link_label text NOT NULL
);
