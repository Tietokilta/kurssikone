import {
  NewReview,
  Review,
  ReactionState,
  ReactionType,
  ReviewAverages,
  ReviewsAndCount,
  CoursesResponse,
  CoursesByIdsResponse,
  Course,
  CourseListSortBy,
  ListSortOrder,
  CourseWithRealisations,
  CourseRealisation,
  TenttiarkistoCourse,
  ExamLanguage,
  ExamFields,
  CourseFilterOptions,
  CourseFilters,
} from '@kurssikone/shared'
import hashIt from 'hash-it'

export const host = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

function toNumberOrNull(value: unknown): number | null {
  if (value == null || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function normalizeCourseRecord(raw: Record<string, unknown>): Course {
  return {
    ...(raw as unknown as Course),
    avgQualityScore: toNumberOrNull(raw.avgQualityScore),
    avgWorkloadScore: toNumberOrNull(raw.avgWorkloadScore),
    reviewCount: Number(raw.reviewCount ?? 0),
  }
}

const get = async (
  pathParts: string[],
  query: { [key: string]: string | undefined | null } = {}
) => {
  let url = `${host}/${pathParts.join('/')}`

  for (const param in { ...query }) {
    if (query[param] === undefined || query[param] === null || query[param] === '') {
      delete query[param]
    }
  }

  const queryString = new URLSearchParams(query as { [key: string]: string }).toString()

  url += queryString ? `?${queryString}` : ''

  const response = await fetch(url)

  if (response.status === 404) {
    return null
  }

  return await response.json()
}

const post = async (pathParts: string[], body: { [key: string]: unknown }) => {
  const url = `${host}/${pathParts.join('/')}`

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new Error(`POST request failed with status ${response.status}`)
  }
}

const del = async (pathParts: string[], body: { [key: string]: unknown }) => {
  const url = `${host}/${pathParts.join('/')}`

  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new Error(`DELETE request failed with status ${response.status}`)
  }
}

export const getReviewsForCourseExcludingUserReview = async (
  courseCode: string,
  userId?: string,
  reactorId?: string
) => {
  return (await get(['reviews', 'course', courseCode], {
    userIdToExclude: userId,
    reactorId,
  })) as ReviewsAndCount | null
}

export const getAveragesForCourse = async (courseCode: string) => {
  const json = await get(['reviews', 'course', courseCode, 'averages'])

  if (!json) {
    return null
  }

  Object.entries(json).forEach(([key, value]) => {
    json[key] = Number(value)
  })

  return json as ReviewAverages
}

export const getUserReviewForCourse = async (courseCode: string, userId: string) => {
  return (await get(['reviews', 'course', courseCode, 'user', userId])) as Review | null
}

export const getUser = async (userId: string) => {
  return await get(['users', userId])
}

export const makeUser = async (userId: string) => {
  const hash = hashIt({ userId })
  await post(['users'], { id: userId, hash })
}

export const makeOrEditReview = async (newReview: NewReview) => {
  const { userId, courseCode } = newReview
  const hash = hashIt({ userId, courseCode })
  await post(['reviews'], { ...newReview, hash })
}

export const deleteReview = async (reviewId: number, userId: string) => {
  const body = { id: reviewId, userId }
  await del(['reviews', reviewId.toString()], {
    hash: hashIt(body),
    ...body,
  })
}

const sendReaction = async (
  method: 'POST' | 'DELETE',
  reviewId: number,
  reactorId: string,
  type: ReactionType
) => {
  const body = { reactorId, reviewId, type }
  const response = await fetch(`${host}/reviews/${reviewId}/reactions`, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ...body, hash: hashIt(body) }),
  })
  if (!response.ok) {
    throw new Error(`Reaction request failed with status ${response.status}`)
  }
  return (await response.json()) as ReactionState
}

export const addReaction = (reviewId: number, reactorId: string, type: ReactionType) =>
  sendReaction('POST', reviewId, reactorId, type)

export const removeReaction = (reviewId: number, reactorId: string, type: ReactionType) =>
  sendReaction('DELETE', reviewId, reactorId, type)

export const getCourses = async (
  search?: string,
  limit?: number,
  offset?: number,
  sortBy?: CourseListSortBy,
  sortOrder?: ListSortOrder,
  filters?: CourseFilters
): Promise<CoursesResponse> => {
  const query: Record<string, string | null> = {
    search: search || null,
    limit: limit?.toString() || null,
    offset: offset?.toString() || null,
    sortBy: sortBy || null,
    sortOrder: sortOrder || null,
  }

  if (filters) {
    if (filters.creditsMin != null) query.creditsMin = filters.creditsMin.toString()
    if (filters.creditsMax != null) query.creditsMax = filters.creditsMax.toString()
    if (filters.periods?.length) query.periods = filters.periods.join(',')
    if (filters.excludedPeriods?.length) query.excludedPeriods = filters.excludedPeriods.join(',')
    if (filters.departments?.length) query.departments = filters.departments.join(',')
    if (filters.levels?.length) query.levels = filters.levels.join(',')
    if (filters.minRating != null) query.minRating = filters.minRating.toString()
    if (filters.hasReviews) query.hasReviews = 'true'
    if (filters.curriculumPeriods?.length)
      query.curriculumPeriods = filters.curriculumPeriods.join(',')
  }

  const result = (await get(['courses'], query)) as CoursesResponse | null
  if (!result) {
    return { courses: [], total: 0, limit: limit ?? 50, offset: offset ?? 0 }
  }
  return {
    ...result,
    courses: result.courses.map((c) =>
      normalizeCourseRecord(c as unknown as Record<string, unknown>)
    ),
  }
}

export const getFilterOptions = async (): Promise<CourseFilterOptions> => {
  return (await get(['courses', 'filter-options'])) as CourseFilterOptions
}

export const getCoursesByIds = async (ids: string[]): Promise<Course[]> => {
  const unique = [...new Set(ids.filter(Boolean))]
  if (unique.length === 0) return []

  const result = (await get(['courses'], {
    ids: unique.join(','),
  })) as CoursesByIdsResponse | null
  if (!result?.courses) return []
  return result.courses.map((c) => normalizeCourseRecord(c as unknown as Record<string, unknown>))
}

export const getCoursesByCodes = async (codes: string[]): Promise<Course[]> => {
  const unique = [...new Set(codes.filter(Boolean))]
  if (unique.length === 0) return []

  const result = (await get(['courses'], {
    codes: unique.join(','),
  })) as CoursesByIdsResponse | null
  if (!result?.courses) return []
  return result.courses.map((c) => normalizeCourseRecord(c as unknown as Record<string, unknown>))
}

export const getCourseByCode = async (code: string): Promise<CourseWithRealisations[] | null> => {
  const rows = (await get(['courses', code])) as CourseWithRealisations[] | null
  if (!rows) return null
  return rows.map((c) => ({
    ...normalizeCourseRecord(c as unknown as Record<string, unknown>),
    courseRealisations: c.courseRealisations ?? [],
  }))
}

export const getCourseRealisations = async (code: string): Promise<CourseRealisation[]> => {
  const result = await get(['courses', code, 'realisations'])
  return (result || []) as CourseRealisation[]
}

/** Sent as a header so request logs never record it. */
const userIdHeader = (userId?: string): HeadersInit => (userId ? { 'X-User-Id': userId } : {})

/** Throws the backend's error message, so forms can show it. */
export const fetchOrThrow = async (url: string, init: RequestInit = {}) => {
  const response = await fetch(url, init)
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.error ?? `Request failed with status ${response.status}`)
  }
  return response
}

export const getExamsForCourse = async (
  courseCode: string,
  userId?: string
): Promise<TenttiarkistoCourse | null> => {
  const response = await fetch(`${host}/exams/${encodeURIComponent(courseCode)}`, {
    headers: userIdHeader(userId),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`)
  return response.json()
}

export const getExamLanguages = async (): Promise<ExamLanguage[]> =>
  ((await get(['exams', 'languages'])) ?? []) as ExamLanguage[]

const examFormData = (fields: ExamFields) =>
  Object.entries(fields).reduce((form, [key, value]) => {
    form.append(key, String(value))
    return form
  }, new FormData())

export const uploadExam = async (fields: ExamFields, file: File, userId: string) => {
  const form = examFormData(fields)
  form.append('file', file)
  await fetchOrThrow(`${host}/exams`, { method: 'POST', headers: userIdHeader(userId), body: form })
}

export const editExam = async (examId: number, fields: ExamFields, userId: string) => {
  await fetchOrThrow(`${host}/exams/${examId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...userIdHeader(userId) },
    body: JSON.stringify(fields),
  })
}

export const deleteExam = async (examId: number, userId: string) => {
  await fetchOrThrow(`${host}/exams/${examId}`, { method: 'DELETE', headers: userIdHeader(userId) })
}
