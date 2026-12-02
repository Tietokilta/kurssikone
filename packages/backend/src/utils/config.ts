import dotenv from 'dotenv'
dotenv.config()

const PORT = process.env.PORT || 3001

const { POSTGRES_HOST, POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB, POSTGRES_PORT } = process.env
const POSTGRES_URL =
  POSTGRES_HOST && POSTGRES_USER && POSTGRES_DB
    ? `postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}`
    : 'postgres://localhost:5432/kurssikone'

const SISU_COURSE_API_KEY = process.env.SISU_COURSE_API_KEY || ''
const ADMIN_SECRET = process.env.ADMIN_SECRET || ''
const JWT_SECRET = process.env.JWT_SECRET || ''

// Tenttiarkisto's database and blob storage, shared with the old Django app during the transition
const { TENTTIARKISTO_DB_HOST, TENTTIARKISTO_DB_USER, TENTTIARKISTO_DB_PASSWORD } = process.env
const TENTTIARKISTO_DB_NAME = process.env.TENTTIARKISTO_DB_NAME || 'tenttiarkisto'
const TENTTIARKISTO_POSTGRES_URL =
  TENTTIARKISTO_DB_HOST && TENTTIARKISTO_DB_USER
    ? `postgres://${encodeURIComponent(TENTTIARKISTO_DB_USER)}:${encodeURIComponent(TENTTIARKISTO_DB_PASSWORD ?? '')}@${TENTTIARKISTO_DB_HOST}:5432/${TENTTIARKISTO_DB_NAME}`
    : `postgres://localhost:5432/${TENTTIARKISTO_DB_NAME}`
const EXAM_STORAGE_CONNECTION_STRING = process.env.EXAM_STORAGE_CONNECTION_STRING || ''
const EXAM_CONTAINER = process.env.EXAM_CONTAINER || 'exams'

export {
  PORT,
  POSTGRES_URL,
  SISU_COURSE_API_KEY,
  ADMIN_SECRET,
  JWT_SECRET,
  TENTTIARKISTO_POSTGRES_URL,
  EXAM_STORAGE_CONNECTION_STRING,
  EXAM_CONTAINER,
}
