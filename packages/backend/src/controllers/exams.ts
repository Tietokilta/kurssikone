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

/** Hash of a registered user's ID, or null. */
const registeredUserHash = async (userId: unknown) => {
  if (typeof userId !== 'string' || !userId) return null
  const hash = hashUserId(userId)
  return (await User.findByPk(hash)) ? hash : null
}

router.get('/languages', async (_req, res) => {
  res.json(await getLanguages())
})

router.get('/:courseCode', async (req, res) => {
  const { userId } = req.query
  const course = await getCourseExams(
    req.params.courseCode,
    typeof userId === 'string' && userId ? hashUserId(userId) : null
  )
  if (!course) return res.status(404).json({ error: 'Course not found' })
  res.json(course)
})

router.post('/', singleFile, async (req, res) => {
  const userHash = await registeredUserHash(req.body.userId)
  if (!userHash) return res.status(401).json({ error: 'Unknown user' })
  if (!req.file) return res.status(400).json({ error: 'Missing file' })
  const fields = parseExamFields(req.body)
  if (typeof fields === 'string') return res.status(400).json({ error: fields })

  const result = await createExam(fields, req.file, userHash)
  if (typeof result === 'string') return res.status(400).json({ error: result })
  res.status(201).json(result)
})

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id)
  const userHash = await registeredUserHash(req.body.userId)
  if (!userHash || !(await isExamOwner(id, userHash))) return res.status(403).end()
  const fields = parseExamFields(req.body)
  if (typeof fields === 'string') return res.status(400).json({ error: fields })

  const result = await updateExam(id, fields)
  if (!result) return res.status(404).end()
  if (typeof result === 'string') return res.status(400).json({ error: result })
  res.status(204).end()
})

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id)
  const userHash = await registeredUserHash(req.body?.userId)
  if (!userHash || !(await isExamOwner(id, userHash))) return res.status(403).end()

  res.status((await deleteExam(id)) ? 204 : 404).end()
})

export default router
