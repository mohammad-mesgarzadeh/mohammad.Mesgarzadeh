import { services } from '@/data/services'
import { siteConfig } from '@/data/site'
import type { ContactInquiryPayload } from '@/lib/contactApi'

export interface ContactFormValues {
  name: string
  email: string
  subject: string
  service: string
  budget: string
  message: string
  website: string
}

export type ContactEditableField = 'name' | 'email' | 'subject' | 'service' | 'budget' | 'message'

export type ContactFormErrors = Partial<Record<ContactEditableField | '_form', string>>

export const contactFieldOrder: ContactEditableField[] = [
  'name',
  'email',
  'subject',
  'service',
  'budget',
  'message',
]

export const contactLimits = {
  nameMin: 2,
  nameMax: 120,
  subjectMin: 3,
  subjectMax: 200,
  messageMin: 10,
  messageMax: 5000,
  budgetMax: 120,
} as const

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const contactServiceOptions = services.map((service) => ({
  value: service.id,
  label: service.title,
}))

export const allowedContactServices = contactServiceOptions.map((option) => option.value)

export function createEmptyContactForm(): ContactFormValues {
  return {
    name: '',
    email: '',
    subject: '',
    service: '',
    budget: '',
    message: '',
    website: '',
  }
}

export function validateContactForm(
  values: ContactFormValues,
  allowedServices: readonly string[] = allowedContactServices,
): ContactFormErrors {
  const errors: ContactFormErrors = {}
  const name = values.name.trim()
  if (name.length < contactLimits.nameMin) {
    errors.name = 'Please enter your name.'
  } else if (name.length > contactLimits.nameMax) {
    errors.name = `Name must be ${contactLimits.nameMax} characters or fewer.`
  }

  const email = values.email.trim()
  if (!emailPattern.test(email)) {
    errors.email = 'Please enter a valid email address.'
  }

  const subject = values.subject.trim()
  if (subject.length === 0) {
    errors.subject = 'Please enter a subject.'
  } else if (subject.length < contactLimits.subjectMin) {
    errors.subject = `Subject must be at least ${contactLimits.subjectMin} characters.`
  } else if (subject.length > contactLimits.subjectMax) {
    errors.subject = `Subject must be ${contactLimits.subjectMax} characters or fewer.`
  }

  const service = values.service.trim()
  if (service.length === 0) {
    errors.service = 'Please select a service.'
  } else if (!allowedServices.includes(service)) {
    errors.service = 'Please select a valid service.'
  }

  if (values.budget.trim().length > contactLimits.budgetMax) {
    errors.budget = `Budget notes must be ${contactLimits.budgetMax} characters or fewer.`
  }

  const message = values.message.trim()
  if (message.length < contactLimits.messageMin) {
    errors.message = 'Please add a little more detail about the project (at least 10 characters).'
  } else if (message.length > contactLimits.messageMax) {
    errors.message = `Message must be ${contactLimits.messageMax} characters or fewer.`
  }

  return errors
}

export function toContactFormErrors(fields?: Record<string, string>): ContactFormErrors {
  const errors: ContactFormErrors = {}
  if (!fields) {
    return errors
  }

  for (const field of [...contactFieldOrder, '_form'] as const) {
    const message = fields[field]
    if (typeof message === 'string' && message.length > 0) {
      errors[field] = message
    }
  }

  return errors
}

export function buildContactPayload(values: ContactFormValues): ContactInquiryPayload {
  const budget = values.budget.trim()

  return {
    name: values.name.trim(),
    email: values.email.trim(),
    subject: values.subject.trim(),
    service: values.service.trim(),
    ...(budget ? { budget } : {}),
    message: values.message.trim(),
    website: values.website,
  }
}

export function getContactServiceTitle(
  serviceId: string,
  serviceList: { id: string; title: string }[] = services,
): string {
  return serviceList.find((service) => service.id === serviceId)?.title ?? 'General inquiry'
}

export function buildMailtoUrl(
  values: ContactFormValues,
  serviceList: { id: string; title: string }[] = services,
  email: string = siteConfig.email,
): string {
  const serviceTitle = getContactServiceTitle(values.service.trim(), serviceList)
  const budget = values.budget.trim()
  const body = [
    'Hi Mohammad,',
    '',
    values.message.trim(),
    '',
    `Service: ${serviceTitle}`,
    ...(budget ? [`Budget: ${budget}`] : []),
    '',
    `— ${values.name.trim()}`,
    values.email.trim(),
  ].join('\n')

  return `mailto:${email || siteConfig.email}?subject=${encodeURIComponent(values.subject.trim())}&body=${encodeURIComponent(body)}`
}
