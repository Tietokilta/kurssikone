import { describe, it, expect } from 'vitest'
import { contentTypeFor, examFileName, normalizeCourseCode, parseExamFields } from './exams'

const valid = { courseCode: 'CS-A1110', desc: ' midterm ', examDate: '2026-10-01', langId: '2' }

describe('parseExamFields', () => {
  it('accepts and trims valid fields', () => {
    expect(parseExamFields(valid)).toEqual({
      courseCode: 'CS-A1110',
      desc: 'midterm',
      examDate: '2026-10-01',
      langId: 2,
    })
  })

  it.each([
    [{ courseCode: '' }, 'Missing course'],
    [{ desc: '  ' }, 'Description must be 1-100 characters'],
    [{ desc: 'x'.repeat(101) }, 'Description must be 1-100 characters'],
    [{ examDate: '1.10.2026' }, 'Invalid exam date'],
    [{ examDate: '2026-13-45' }, 'Invalid exam date'],
    [{ langId: 'en' }, 'Invalid language'],
  ])('rejects %o', (override, error) => {
    expect(parseExamFields({ ...valid, ...override })).toBe(error)
  })
})

describe('contentTypeFor', () => {
  it('allows tenttiarkisto extensions case-insensitively', () => {
    expect(contentTypeFor('Exam.PDF')).toBe('application/pdf')
    expect(contentTypeFor('scan.jpeg')).toBe('image/jpeg')
  })

  it('rejects anything else', () => {
    expect(contentTypeFor('exam.html')).toBe(null)
    expect(contentTypeFor('exam')).toBe(null)
  })
})

describe('examFileName', () => {
  it('matches Django upload_to naming', () => {
    expect(examFileName(42, 'Final Exam.PDF')).toBe('exams/42.pdf')
  })
})

describe('normalizeCourseCode', () => {
  it('ignores dashes and case', () => {
    expect(normalizeCourseCode('cs-a1110')).toBe('CSA1110')
  })
})
