import {
  Model,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
  ForeignKey,
} from 'sequelize';
import { sequelize } from '../config/db';
import { Lookup } from './lookup';

export enum PromptSource {
  API = 'api',
  CHATGPT_UI = 'chatgpt_ui',
}

export enum PromptRunStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
}
export interface PromptAnalysisResult {
  mentions: BrandMention[];
}

interface BrandMention {
  brandName: string;
  mentionCount: number;
  context: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
  citedPages?: CitedPage[];
  position: number;
  isRecommended: boolean;
}

interface CitedPage {
  page: string;
  context: string;
}

class PromptRun extends Model<
  InferAttributes<PromptRun>,
  InferCreationAttributes<PromptRun>
> {
  declare id: CreationOptional<string>;
  declare lookup_id: ForeignKey<Lookup['id']>;

  declare prompt: string;
  declare model: CreationOptional<string>;
  declare source: CreationOptional<PromptSource>;

  declare response: CreationOptional<string | null>;
  declare brandResults: CreationOptional<PromptAnalysisResult>;

  declare status: CreationOptional<PromptRunStatus>;

  declare created_at: CreationOptional<Date>;
}

PromptRun.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },

    lookup_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'lookups',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },

    prompt: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    model: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: 'gpt-4o',
    },

    source: {
      type: DataTypes.ENUM(PromptSource.API, PromptSource.CHATGPT_UI),
      allowNull: false,
      defaultValue: PromptSource.API,
    },

    response: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    brandResults: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: {},
    },

    status: {
      type: DataTypes.ENUM(
        PromptRunStatus.PENDING,
        PromptRunStatus.COMPLETED,
        PromptRunStatus.FAILED
      ),
      allowNull: false,
      defaultValue: PromptRunStatus.PENDING,
    },

    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'prompt_run',
    modelName: 'prompt_run',
    timestamps: false,
    underscored: true,

    indexes: [{ fields: ['lookup_id'] }, { fields: ['status'] }],
  }
);

export { PromptRun };
