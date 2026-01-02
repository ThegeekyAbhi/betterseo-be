import { Request, Response, NextFunction } from 'express';
import { body, query, param } from 'express-validator';
import { validationResult } from 'express-validator';
import createError from 'http-errors';

const handleValidationErrors = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessage = errors.array()[0].msg;
    throw createError.BadRequest(errorMessage);
  }
  next();
};

export const validateCreateUser = [
  body('email')
    .exists({ checkFalsy: true })
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Invalid email address')
    .normalizeEmail(),

  body('password')
    .if(body('auth_provider').equals('email'))
    .exists({ checkFalsy: true })
    .withMessage('Password is required for email auth')
    .isLength({ min: 8, max: 100 })
    .withMessage('Password must be between 8 and 100 characters'),

  body('firstName')
    .if(body('auth_provider').equals('email'))
    .exists({ checkFalsy: true })
    .withMessage('First name is required for email auth')
    .isLength({ min: 3, max: 100 })
    .withMessage('First name must be between 3 and 100 characters'),

  body('lastName')
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ min: 3, max: 100 })
    .withMessage('Last name must be between 3 and 100 characters if provided'),

  handleValidationErrors,
];

export const validateLoginUser = [
  body('email')
    .exists({ checkFalsy: true })
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Invalid email address')
    .normalizeEmail(),

  body('password')
    .if(body('auth_provider').equals('email'))
    .exists({ checkFalsy: true })
    .withMessage('Password is required for email auth')
    .isLength({ min: 8, max: 100 })
    .withMessage('Password must be between 8 and 100 characters'),
];
