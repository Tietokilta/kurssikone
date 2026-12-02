import express, { NextFunction, Request, Response } from 'express'
import multer from 'multer'
import { User } from '../models'
import { hashUserId } from '../utils/hashUserId'
import {
  MAX_FILE_SIZE,
  createExam,
  deleteExam,
  getCourseExams,
  getLanguages,
  isExamOwner,
  parseExamFields,
  updateExam,
} from '../tenttiarkisto/exams'

const router = express.Router()

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
})

const singleFile = (req: Request, res: Response, next: NextFunction) =>
  upload.single('file')(req, res, (error: unknown) =>
    error instanceof multer.MulterError
      ? res.status(400).json({ error: error.message })
      : next(error)
  )

/** The user ID travels in a header, which the request logger doesn't record. */
const userIdHeader = (req: Request) => req.get('X-User-Id') || null

/** Hash of a registered user's ID, or null. */
const registeredUserHash = async (req: Request) => {
  const userId = userIdHeader(req)
  if (!userId) return null
  const hash = hashUserId(userId)
  return (await User.findByPk(hash)) ? hash : null
}

/** Checked before the upload is buffered, so unknown users can't fill memory. */
const requireUser = async (req: Request, res: Response, next: NextFunction) => {
  const userHash = await registeredUserHash(req)
  if (!userHash) return res.status(401).json({ error: 'Unknown user' })
  res.locals.userHash = userHash
  next()
}

/** Owner of the exam in the URL; also rejects non-numeric IDs. */
const requireOwner = async (req: Request, res: Response, next: NextFunction) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) return res.status(404).end()
  const userHash = await registeredUserHash(req)
  if (!userHash || !(await isExamOwner(id, userHash))) return res.status(403).end()
  res.locals.examId = id
  next()
}

router.get('/languages', async (_req, res) => {
  res.json(await getLanguages())
})

router.get('/:courseCode', async (req, res) => {
  const userId = userIdHeader(req)
  const course = await getCourseExams(req.params.courseCode, userId && hashUserId(userId))
  if (!course) return res.status(404).json({ error: 'Course not found' })
  res.json(course)
})

router.post('/', requireUser, singleFile, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Missing file' })
  const fields = parseExamFields(req.body)
  if (typeof fields === 'string') return res.status(400).json({ error: fields })

  const result = await createExam(fields, req.file, res.locals.userHash)
  if (typeof result === 'string') return res.status(400).json({ error: result })
  res.status(201).json(result)
})

router.put('/:id', requireOwner, async (req, res) => {
  const fields = parseExamFields(req.body)
  if (typeof fields === 'string') return res.status(400).json({ error: fields })

  const result = await updateExam(res.locals.examId, fields)
  if (!result) return res.status(404).end()
  if (typeof result === 'string') return res.status(400).json({ error: result })
  res.status(204).end()
})

router.delete('/:id', requireOwner, async (_req, res) => {
  res.status((await deleteExam(res.locals.examId)) ? 204 : 404).end()
})

export default router
