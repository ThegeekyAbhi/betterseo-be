export interface ResponsePayload {
  status?: number;
  message?: string;
  data?: any;
}

export interface ResponseObject {
  status: number;
  message: string;
  data?: any;
}

import { Request, Response, NextFunction } from 'express';

export const asyncHandler = (
  handler: (req: Request, res: Response, next: NextFunction) => Promise<any>,
  controllerName: string
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await handler(req, res, next);
    } catch (error: any) {
      console.log(
        `Got error from controller controllerName ${controllerName}: `,
        error
      );

      (error as any).controller = controllerName;
      next(error);
    }
  };
};

export const httpResponse = ({
  status = 200,
  message = 'Success',
  data = null,
}: ResponsePayload): ResponseObject => {
  return { status, message, data };
};
