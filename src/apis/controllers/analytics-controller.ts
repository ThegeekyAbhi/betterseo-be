import { asyncHandler } from '../utils/helpers/asyncHandler';
import { Request, Response } from 'express';
import { Lookup, LookupStatus } from '../../shared/model/lookup';
import { generatePromptsQueue } from '../../shared/queues/generate-prompts-queue';
import { PromptRun } from '../../shared/model/promptRun';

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

    console.time('Fetching');
    const { rows: analytics, count: total } = await Lookup.findAndCountAll({
      where: {
        user_id: userId,
      },
      limit,
      offset,
      attributes: ['id', 'category', 'brands', 'status', 'created_at'],
      order: [['created_at', 'DESC']],
    });

    console.timeEnd('Fetching');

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
      lookupId: lookup.id,
    });

    res.status(200).json({
      success: true,
      message: 'Analytics fetched successfully',
    });
  },
  'startAnalysis'
);

export const getLookup = asyncHandler(async (req: Request, res: Response) => {
  const { lookupId } = req.params;
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized',
    });
  }

  const lookup = await Lookup.findOne({
    where: {
      id: lookupId,
      user_id: userId,
    },
  });

  if (!lookup) {
    return res.status(404).json({
      success: false,
      message: 'Lookup not found',
    });
  }

  res.status(200).json({
    success: true,
    data: {
      id: lookup.id,
      category: lookup.category,
      brandNames: lookup.brands,
      status: lookup.status,
      results: lookup.results,
      createdAt: lookup.created_at,
      updatedAt: lookup.updated_at,
    },
  });
}, 'getLookup');

export const getPromptDetails = asyncHandler(
  async (req: Request, res: Response) => {
    const { promptId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const promptDetails = await PromptRun.findOne({
      where: {
        id: promptId,
      },
      attributes: [
        'id',
        'prompt',
        'source',
        'model',
        'response',
        'brand_results',
        'status',
        'created_at',
      ],
    });

    if (!promptDetails) {
      return res.status(404).json({
        success: false,
        message: 'Lookup not found',
      });
    }

    res.status(200).json({
      success: true,
      data: promptDetails,
    });
  },
  'getLookup'
);

export const getPromptsByLookupId = asyncHandler(
  async (req: Request, res: Response) => {
    const { lookupId } = req.query;

    const userId = req.user?.id;

    if (!userId || !lookupId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const promptDetails = await PromptRun.findAll({
      where: {
        lookup_id: lookupId as string,
      },
      attributes: [
        'id',
        'prompt',
        'source',
        'model',
        // 'response',
        // 'brand_results',
        'status',
        'created_at',
      ],
    });

    if (!promptDetails) {
      return res.status(404).json({
        success: false,
        message: 'Lookup not found',
      });
    }

    res.status(200).json({
      success: true,
      data: promptDetails,
    });
  },
  'getLookup'
);
