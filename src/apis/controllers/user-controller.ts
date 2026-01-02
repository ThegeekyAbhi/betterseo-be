import { asyncHandler } from '../utils/helpers/asyncHandler';
import { Request, Response } from 'express';
import { AuthProvider, User } from '../../shared/model/user';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Lookup } from '../../shared/model/lookup';

const { JWT_SECRET } = process.env;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined');
}

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, firstName, lastName } = req.body;

  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) {
    return res.status(400).json({
      success: false,
      message: 'User already exists',
    });
  }

  const SALT_ROUNDS = 10;
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const newUser = await User.create({
    email,
    password: passwordHash,
    firstName: firstName,
    lastName: lastName || null,
    auth_provider: AuthProvider.EMAIL,
  });

  const token = jwt.sign({ userId: newUser.id }, JWT_SECRET, {
    expiresIn: '7d',
  });

  res.status(200).json({
    success: true,
    message: 'User created successfully',
    token,
    user: {
      id: newUser.id,
      email: newUser.email,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      auth_provider: newUser.auth_provider,
      created_at: newUser.created_at,
    },
  });
}, 'createUser');

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    throw new Error('No user exists');
  }

  const user = await User.findOne({
    where: { id: userId },
    attributes: ['id', 'email', 'firstName', 'lastName'],
  });

  res.status(200).json({
    success: true,
    user,
  });
}, 'getUser');
export const loginUser = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required',
    });
  }

  const user = await User.findOne({ where: { email } });

  if (!user || !user.password) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  const passwordMatch = await bcrypt.compare(password, user.password);

  if (!passwordMatch) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  const token = jwt.sign({ userId: user.id }, JWT_SECRET, {
    expiresIn: '7d',
  });

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      auth_provider: user.auth_provider,
      created_at: user.created_at,
    },
  });
}, 'loginUser');
