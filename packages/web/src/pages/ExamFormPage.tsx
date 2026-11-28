import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ExamLanguage, NewAccountNotification } from '@kurssikone/shared'
import {
  editExam,
  getExamLanguages,
  getExamsForCourse,
  getUser,
  makeUser,
  uploadExam,
} from '../api/client'
import { editAdminExam } from '../api/adminClient'
import { useAdminAuth } from '../contexts/AdminAuthContext'
import { getAnonymousReactorId, getUserId, setUserId } from '../utils/userStorage'

const ACCEPTED_FILES = '.pdf,.jpg,.jpeg,.tiff,.txt,.png,.gif'
const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500'

// Local date; toISOString would give yesterday's date shortly after midnight in Finland
const today = () => new Date().toLocaleDateString('sv-SE')

const ExamFormPage = () => {
  const { courseCode = '', examId } = useParams<{ courseCode: string; examId?: string }>()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { token } = useAdminAuth()
  const [userId, setUserIdState] = useState(getUserId)
  const [languages, setLanguages] = useState<ExamLanguage[]>([])
  const [code, setCode] = useState(courseCode)
  const [desc, setDesc] = useState('')
  const [examDate, setExamDate] = useState(today)
  const [langId, setLangId] = useState<number | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const isEditing = examId !== undefined
  const courseUrl = `/course/${encodeURIComponent(courseCode)}#exams`

  useEffect(() => {
    const load = async () => {
      const langs = await getExamLanguages()
      setLanguages(langs)
      setLangId(langs[0]?.id ?? null)
      if (!isEditing) return
      const exam = (await getExamsForCourse(courseCode))?.exams.find((e) => e.id === Number(examId))
      if (!exam) return setError(t('web.examNotFound'))
      setDesc(exam.desc)
      setExamDate(exam.exam_date)
      setLangId(exam.lang_id ?? null)
    }
    load()
      .catch(() => setError(t('shared.genericError')))
      .finally(() => setIsLoading(false))
    // Load once per exam: reloading on a language switch or sign-in would wipe the form
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseCode, examId])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!isEditing && !file) return setError(t('web.examFileMissing'))
    const fields = { courseCode: code.trim(), desc, examDate, langId: langId ?? 0 }
    setIsSaving(true)
    setError(null)
    try {
      if (!isEditing) await uploadExam(fields, file!, userId!)
      else if (token) await editAdminExam(token, Number(examId), fields)
      else await editExam(Number(examId), fields, userId!)
      navigate(`/course/${encodeURIComponent(fields.courseCode)}#exams`)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('shared.genericError'))
    } finally {
      setIsSaving(false)
    }
  }

  const needsAccount = !userId && !(isEditing && token)

  return (
    <div className="max-w-xl">
      <Link to={courseUrl} className="text-blue-600 underline hover:text-blue-800">
        {courseCode}
      </Link>
      <h1 className="text-2xl font-medium my-6">
        {t(isEditing ? 'web.editExamTitle' : 'web.addExamTitle')}
      </h1>

      {isLoading ? (
        <p className="text-gray-600">{t('shared.loading')}</p>
      ) : needsAccount ? (
        <NewAccountNotification
          generatedUserId={getAnonymousReactorId()}
          updateLocalState={async () => setUserIdState(getUserId())}
          setIsMakingNewReview={() => {}}
          setUserId={setUserId}
          getUser={getUser}
          makeUser={makeUser}
        />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            {t('web.examCourseCode')}
            <input
              className={inputClass}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={!isEditing}
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            {t('web.examDescription')}
            <input
              className={inputClass}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={t('web.examDescriptionHint')}
              maxLength={100}
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            {t('web.examDate')}
            <input
              type="date"
              className={inputClass}
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1">
            {t('web.examLanguage')}
            <select
              className={inputClass}
              value={langId ?? ''}
              onChange={(e) => setLangId(Number(e.target.value))}
              required
            >
              {languages.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.name}
                </option>
              ))}
            </select>
          </label>
          {!isEditing && (
            <label className="flex flex-col gap-1">
              {t('web.examFile')}
              <input
                type="file"
                accept={ACCEPTED_FILES}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <span className="text-sm text-gray-500">{t('web.examFileHint')}</span>
            </label>
          )}
          {error && <p className="text-red-600">{error}</p>}
          <div className="flex gap-2">
            <Link to={courseUrl} className="btn-secondary">
              {t('web.cancel')}
            </Link>
            <button type="submit" className="btn-primary" disabled={isSaving}>
              {t(isSaving ? 'web.savingExam' : 'web.saveExam')}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default ExamFormPage
