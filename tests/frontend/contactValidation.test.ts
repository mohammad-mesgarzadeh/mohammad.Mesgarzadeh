import { describe, expect, it } from 'vitest'
import {
  buildContactPayload,
  buildMailtoUrl,
  createEmptyContactForm,
  validateContactForm,
  type ContactFormValues,
} from '@/features/contact/contactValidation'

const validValues: ContactFormValues = {
  name: '  Ada Lovelace ',
  email: ' ada@example.com ',
  subject: ' New portfolio website ',
  service: 'website-development',
  budget: ' Flexible ',
  message: ' I would like to discuss a new portfolio website. ',
  website: '',
}

describe('contact form validation', () => {
  it('accepts a complete form', () => {
    expect(validateContactForm(validValues)).toEqual({})
  })

  it('preserves required field validation and validates service', () => {
    const errors = validateContactForm(createEmptyContactForm())
    expect(errors).toMatchObject({
      name: expect.any(String),
      email: expect.any(String),
      subject: expect.any(String),
      service: 'Please select a service.',
      message: expect.any(String),
    })

    expect(validateContactForm({ ...validValues, service: 'made-up-service' }).service).toBe(
      'Please select a valid service.',
    )
  })

  it('validates subject, budget, and message lengths', () => {
    expect(validateContactForm({ ...validValues, subject: 'ab' }).subject).toContain('at least')
    expect(validateContactForm({ ...validValues, subject: 'a'.repeat(201) }).subject).toContain(
      '200',
    )
    expect(validateContactForm({ ...validValues, budget: 'a'.repeat(121) }).budget).toContain('120')
    expect(validateContactForm({ ...validValues, message: 'short' }).message).toContain(
      'at least 10',
    )
    expect(validateContactForm({ ...validValues, message: 'a'.repeat(5001) }).message).toContain(
      '5000',
    )
  })
})

describe('contact payload helpers', () => {
  it('trims values and omits an empty optional budget', () => {
    expect(buildContactPayload({ ...validValues, budget: '   ' })).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      subject: 'New portfolio website',
      service: 'website-development',
      message: 'I would like to discuss a new portfolio website.',
      website: '',
    })
  })

  it('builds an encoded mailto draft with the selected service', () => {
    const url = buildMailtoUrl(validValues)
    expect(url.startsWith('mailto:m_mesgarzade@yahoo.com?subject=')).toBe(true)
    const decoded = decodeURIComponent(url)
    expect(decoded).toContain('subject=New portfolio website')
    expect(decoded).toContain('Service: Website Development')
    expect(decoded).toContain('Budget: Flexible')
    expect(decoded).toContain('— Ada Lovelace')
  })
})
