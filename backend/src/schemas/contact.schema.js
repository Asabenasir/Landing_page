'use strict';

const { z } = require('zod');

const categories = [
  'software-technology',
  'finance-business-management',
  'data-business-intelligence',
  'maintenance-support',
  'consultation',
  'other',
];

const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/;

function singleLineText(maxLength, minLength = 0) {
  let schema = z.string().trim();

  if (minLength > 0) {
    schema = schema.min(minLength);
  }

  return schema
    .max(maxLength)
    .refine(
      (value) => !CONTROL_CHARACTERS.test(value),
      'This field must contain a single line of text.',
    );
}

function optionalSingleLineText(maxLength) {
  return z.preprocess(
    (value) => (value === '' ? undefined : value),
    singleLineText(maxLength).optional(),
  );
}

const contactInquirySchema = z.object({
  name: singleLineText(100, 2),
  email: z.string().trim().email().max(254),
  company: optionalSingleLineText(120),
  category: z.enum(categories),
  budget: optionalSingleLineText(80),
  timeline: optionalSingleLineText(80),
  message: z.string().trim().min(15).max(5000),
  turnstileToken: z.string().trim().min(1).max(2048),
}).strict();

function validateContactInquiry(input) {
  return contactInquirySchema.safeParse(input);
}

module.exports = { categories, contactInquirySchema, validateContactInquiry };
