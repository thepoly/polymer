import { describe, expect, it } from 'vitest'
import { emailProblem, normalizeEmail } from '@/lib/newsletterEmail'

describe('emailProblem', () => {
  it.each([
    'name@gmail.com',
    'first.last@rpi.edu',
    'Name+news@Example.co.uk',
    '  spaced@example.org  ',
    "o'brien@mail-server.io",
  ])('accepts %s', (email) => {
    expect(emailProblem(email)).toBeNull()
  })

  it.each([
    ['', 'Enter your email address.'],
    ['   ', 'Enter your email address.'],
    ['name gmail.com', 'An email address can’t have spaces in it.'],
    ['namegmail.com', 'Include an @ in your email address.'],
    ['a@b@c.com', 'An email address has only one @.'],
    ['@gmail.com', 'Add the part before the @.'],
    ['name@', 'Add the part after the @, like gmail.com.'],
    ['name@gmail', 'Finish the part after the @, like gmail.com.'],
    ['name@.com', 'The part after the @ doesn’t look right.'],
    ['name@gmail..com', 'The part after the @ doesn’t look right.'],
    ['name@-gmail.com', 'The part after the @ doesn’t look right.'],
    ['name@gmail.c', 'The ending after the last dot doesn’t look right.'],
    ['name@gmail.c0m', 'The ending after the last dot doesn’t look right.'],
    ['.name@gmail.com', 'The part before the @ has a character an email address can’t have.'],
    ['na..me@gmail.com', 'The part before the @ has a character an email address can’t have.'],
    ['na(me)@gmail.com', 'The part before the @ has a character an email address can’t have.'],
  ])('rejects %j', (email, message) => {
    expect(emailProblem(email)).toBe(message)
  })

  it('rejects an address that is too long', () => {
    expect(emailProblem(`${'a'.repeat(65)}@gmail.com`)).toBe('That email address is too long.')
    expect(emailProblem(`a@${'b'.repeat(250)}.com`)).toBe('That email address is too long.')
  })
})

describe('normalizeEmail', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail('  Name@Gmail.COM ')).toBe('name@gmail.com')
  })
})
