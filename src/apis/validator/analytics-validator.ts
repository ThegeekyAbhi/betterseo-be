import { Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validationResult } from 'express-validator';

const handleValidationErrors = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessage = errors.array()[0].msg;
    return res.status(400).json({
      success: false,
      message: errorMessage,
    });
  }
  next();
};

export const validateStartAnalysis = [
  body('brandNames')
    .exists()
    .withMessage('brandNames is required')
    .isArray({ min: 1, max: 5 })
    .withMessage('brandNames must be an array with 1-5 items'),

  body('brandNames.*')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Each brandName must be a non-empty string')
    .isLength({ max: 50 })
    .withMessage('Each brandName must be less than 50 characters'),

  body('category')
    .exists()
    .withMessage('category is required')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('category must be a non-empty string')
    .isLength({ min: 3, max: 100 })
    .withMessage('category must be between 3 and 100 characters'),

  body('model')
    .exists()
    .withMessage('model is required')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('model must be a non-empty string')
    .isIn(['gpt', 'grok', 'llama'])
    .withMessage('model must be gpt, grok, or llama'),

  handleValidationErrors,
];

export const validateGetHistory = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('limit must be between 1 and 50')
    .toInt(),

  query('status')
    .optional()
    .isIn(['PROCESSING', 'COMPLETED', 'FAILED'])
    .withMessage('status must be PROCESSING, COMPLETED, or FAILED'),

  handleValidationErrors,
];

export const validateGetLookup = [
  param('lookupId')
    .exists()
    .withMessage('lookupId is required')
    .isUUID()
    .withMessage('lookupId must be a valid UUID'),

  handleValidationErrors,
];

export const validateGetPromptDetails = [
  param('promptId')
    .exists()
    .withMessage('lookupId is required')
    .isUUID()
    .withMessage('lookupId must be a valid UUID'),

  handleValidationErrors,
];

export const validatePromptsUsed = [
   query('lookupId')
    .exists()
    .withMessage('lookupId is required')
    .isUUID()
    .withMessage('lookupId must be a valid UUID'),

  handleValidationErrors,
]