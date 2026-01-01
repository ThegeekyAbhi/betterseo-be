import { asyncHandler } from '../utils/helpers/asyncHandler';
import { Request, Response } from 'express';
import { Lookup, LookupStatus } from '../../shared/model/lookup';
import { generatePromptsQueue } from '../../shared/queues/generate-prompts-queue';

export const getUserAnalytics = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;

    const { rows: analytics, count: total } = await Lookup.findAndCountAll({
      where: {
        user_id: userId,
      },
      limit,
      offset,
      order: [['created_at', 'DESC']],
    });

    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1;

    res.status(200).json({
      success: true,
      message: 'Analytics fetched successfully',
      data: {
        analytics,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage,
          hasPreviousPage,
        },
      },
    });
  },
  'getUserAnalytics'
);

export const startAnalysis = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { brandNames, category } = req.body;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
    }

    const lookup = await Lookup.create({
      user_id: userId,
      category,
      brands: brandNames,
      status: LookupStatus.QUEUED,
    });

    await generatePromptsQueue.add(generatePromptsQueue.name, {
      category,
      brandNames,
      userId,
      lookupId:lookup.id
    });

    res.status(200).json({
      success: true,
      message: 'Analytics fetched successfully',
    });
  },
  'startAnalysis'
);
