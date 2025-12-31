import { Request, Response, NextFunction } from 'express';
import { body, query } from 'express-validator';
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
      errors: errors.array(),
    });
  }
  next();
};

export const validateGetUserAnalytics = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),

  handleValidationErrors,
];

export const validateStartAnalysis = [
  body('brandNames')
    .exists()
    .withMessage('brandName is required')
    .isArray({ min: 5, max: 5 })
    .withMessage('brandName must be an array of exactly 5 strings'),

  body('brandNames.*')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Each brandName must be a non-empty string'),

  body('category')
    .exists()
    .withMessage('category is required')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('category must be a non-empty string'),

  handleValidationErrors,
];
