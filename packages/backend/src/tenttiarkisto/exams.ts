import path from 'path'
import { fn, col, where, Op, UniqueConstraintError } from 'sequelize'
import { tenttiarkistoDb, TtCourse, TtExam, TtExamFile, TtLang } from './db'
import { blobUrl, deleteBlob, uploadBlob } from './storage'
import { Course, ExamSubmitter } from '../models'

export const MAX_FILE_SIZE = 25 * 1024 * 1024

// Same whitelist as tenttiarkisto
const CONTENT_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.tiff': 'image/tiff',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.gif': 'image/gif',
}

export const contentTypeFor = (filename: string): string | null =>
  CONTENT_TYPES[path.extname(filename).toLowerCase()] ?? null

/** Same naming as Django's upload_to; one file per KurssiKone upload, so no collisions. */
export const examFileName = (examId: number, filename: string) =>
  `exams/${examId}${path.extname(filename).toLowerCase()}`

/** Tenttiarkisto's API matching: ignore dashes and case. */
export const normalizeCourseCode = (code: string) => code.replace(/-/g, '').toUpperCase()

export type ExamFields = { courseCode: string; desc: string; examDate: string; langId: number }

/** Rejects impossible dates like 2026-02-31, which Date.parse accepts. */
const isValidDate = (date: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < '1900-01-01') return false
  const parsed = new Date(`${date}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

/** Today in Helsinki, matching Django's auto_now_add with TIME_ZONE = Europe/Helsinki. */
export const helsinkiToday = (now = new Date()) =>
  now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Helsinki' })

export const parseExamFields = (body: Record<string, unknown>): ExamFields | string => {
  const { courseCode, desc, examDate } = body
  const langId = Number(body.langId)
  if (typeof courseCode !== 'string' || !courseCode) return 'Missing course'
  if (typeof desc !== 'string' || !desc.trim() || desc.trim().length > 100)
    return 'Description must be 1-100 characters'
  if (typeof examDate !== 'string' || !isValidDate(examDate)) return 'Invalid exam date'
  if (!Number.isInteger(langId)) return 'Invalid language'
  return { courseCode, desc: desc.trim(), examDate, langId }
}

const findTtCourse = (code: string) =>
  TtCourse.findOne({
    where: where(fn('upper', fn('replace', col('code'), '-', '')), normalizeCourseCode(code)),
  })

/** Uploads only target Sisu courses; tenttiarkisto gets a course row on first use. */
const findOrCreateTtCourse = async (courseCode: string) => {
  const sisuCourse = await Course.findOne({ where: { code: courseCode } })
  if (!sisuCourse) return null
  const existing = await findTtCourse(sisuCourse.code)
  if (existing) return existing
  try {
    return await TtCourse.create({
      code: sisuCourse.code,
      name: (sisuCourse.nameEn ?? sisuCourse.nameFi ?? sisuCourse.code).slice(0, 100),
    })
  } catch (error) {
    // A concurrent first upload for the same course created it
    if (error instanceof UniqueConstraintError) return findTtCourse(sisuCourse.code)
    throw error
  }
}

const validateFields = async (fields: ExamFields) => {
  if (!(await TtLang.findByPk(fields.langId))) return 'Invalid language'
  return (await findOrCreateTtCourse(fields.courseCode)) ?? 'Unknown course'
}

export const getLanguages = () =>
  TtLang.findAll({ attributes: ['id', 'code', 'name'], order: [['name', 'ASC']] })

/** Tenttiarkisto's /api/courses/<code>/ shape, plus lang_id and is_own for KurssiKone. */
export const getCourseExams = async (courseCode: string, userHash: string | null) => {
  const course = await findTtCourse(courseCode)
  if (!course) return null
  const exams = await TtExam.findAll({
    where: { courseId: course.id },
    include: [
      { model: TtLang, as: 'lang' },
      { model: TtExamFile, as: 'files' },
    ],
    order: [
      ['examDate', 'DESC'],
      [{ model: TtExamFile, as: 'files' }, 'id', 'ASC'],
    ],
  })
  const ownIds = userHash
    ? new Set(
        (
          await ExamSubmitter.findAll({
            where: { examId: { [Op.in]: exams.map((exam) => exam.id) }, userId: userHash },
          })
        ).map((submitter) => submitter.examId)
      )
    : new Set<number>()
  return {
    id: course.id,
    code: course.code,
    name: course.name,
    exams: exams.map((exam) => ({
      id: exam.id,
      desc: exam.desc,
      exam_date: exam.examDate,
      date_added: exam.dateAdded,
      lang: exam.lang?.name ?? '',
      lang_id: exam.langId,
      is_own: ownIds.has(exam.id),
      files: (exam.files ?? []).map((file) => ({ id: file.id, url: blobUrl(file.examFile) })),
    })),
  }
}

export const createExam = async (
  fields: ExamFields,
  file: { originalname: string; buffer: Buffer },
  userHash: string
) => {
  const contentType = contentTypeFor(file.originalname)
  if (!contentType) return 'File type not allowed'
  const course = await validateFields(fields)
  if (typeof course === 'string') return course

  let uploadedName: string | null = null
  try {
    const exam = await tenttiarkistoDb.transaction(async (transaction) => {
      const exam = await TtExam.create(
        {
          courseId: course.id,
          desc: fields.desc,
          examDate: fields.examDate,
          dateAdded: helsinkiToday(),
          langId: fields.langId,
          submitterId: null,
        },
        { transaction }
      )
      uploadedName = examFileName(exam.id, file.originalname)
      await TtExamFile.create({ examId: exam.id, examFile: uploadedName }, { transaction })
      await uploadBlob(uploadedName, file.buffer, contentType)
      await ExamSubmitter.create({ examId: exam.id, userId: userHash })
      return exam
    })
    return { id: exam.id }
  } catch (error) {
    if (uploadedName) await deleteBlob(uploadedName).catch(console.error)
    throw error
  }
}

export const isExamOwner = async (examId: number, userHash: string) =>
  (await ExamSubmitter.findByPk(examId))?.userId === userHash

export const updateExam = async (examId: number, fields: ExamFields) => {
  const exam = await TtExam.findByPk(examId)
  if (!exam) return null
  const course = await validateFields(fields)
  if (typeof course === 'string') return course
  await exam.update({
    courseId: course.id,
    desc: fields.desc,
    examDate: fields.examDate,
    langId: fields.langId,
  })
  return exam
}

export const deleteExam = async (examId: number) => {
  // Read the files inside the transaction, so ones the old app attaches meanwhile are included
  const fileNames = await tenttiarkistoDb.transaction(async (transaction) => {
    const exam = await TtExam.findByPk(examId, { transaction, lock: transaction.LOCK.UPDATE })
    if (!exam) return null
    const files = await TtExamFile.findAll({ where: { examId }, transaction })
    await TtExamFile.destroy({ where: { examId }, transaction })
    await exam.destroy({ transaction })
    return files.map((file) => file.examFile)
  })
  if (!fileNames) return false
  // The exam is gone either way; a leftover blob only needs cleaning up by hand
  await Promise.all(
    fileNames.map((name) =>
      deleteBlob(name).catch((error) => console.error(`Failed to delete blob ${name}:`, error))
    )
  )
  await ExamSubmitter.destroy({ where: { examId } })
  return true
}
