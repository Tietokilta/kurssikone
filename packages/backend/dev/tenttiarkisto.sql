-- Local stand-in for tenttiarkisto's Django schema (exams/migrations/0001_initial.py).
-- Runs on first start of the dev Postgres; for an existing volume run:
--   docker exec -i dev_database psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" < packages/backend/dev/tenttiarkisto.sql
CREATE DATABASE tenttiarkisto;
\c tenttiarkisto

CREATE TABLE exams_course (
  id serial PRIMARY KEY,
  code varchar(20) NOT NULL UNIQUE,
  name varchar(100) NOT NULL
);
CREATE TABLE exams_lang (
  id serial PRIMARY KEY,
  code varchar(3) NOT NULL,
  name varchar(20) NOT NULL
);
CREATE TABLE exams_exam (
  id serial PRIMARY KEY,
  "desc" varchar(100) NOT NULL,
  exam_date date NOT NULL,
  date_added date NOT NULL,
  course_id integer NOT NULL REFERENCES exams_course (id),
  lang_id integer NOT NULL REFERENCES exams_lang (id),
  submitter_id integer
);
CREATE TABLE exams_examfile (
  id serial PRIMARY KEY,
  exam_file varchar(100) NOT NULL,
  exam_id integer NOT NULL REFERENCES exams_exam (id) ON DELETE CASCADE
);

INSERT INTO exams_lang (code, name) VALUES ('fi', 'Finnish'), ('en', 'English'), ('sv', 'Swedish');
