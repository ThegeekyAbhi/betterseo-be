import {
  Model,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
  ForeignKey,
} from 'sequelize';
import { sequelize } from '../config/db';
import { PromptRun } from './promptRun';

export enum Sentiment {
  POSITIVE = 'positive',
  NEUTRAL = 'neutral',
  NEGATIVE = 'negative',
}

class BrandMention extends Model<
  InferAttributes<BrandMention>,
  InferCreationAttributes<BrandMention>
> {
  declare id: CreationOptional<string>;
  declare prompt_run_id: ForeignKey<PromptRun['id']>;

  declare brand: string;
  declare mentioned: CreationOptional<boolean>;

  declare mention_count: CreationOptional<number>;
  declare rank: CreationOptional<number | null>;

  declare contexts: CreationOptional<string[] | null>;
  declare sentiment: CreationOptional<Sentiment | null>;

  declare citations: CreationOptional<Record<string, any> | null>;

  declare created_at: CreationOptional<Date>;
}

BrandMention.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },

    prompt_run_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'prompt_runs',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },

    brand: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    mentioned: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },

    mention_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },

    rank: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },

    contexts: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      allowNull: true,
    },

    sentiment: {
      type: DataTypes.ENUM(
        Sentiment.POSITIVE,
        Sentiment.NEUTRAL,
        Sentiment.NEGATIVE
      ),
      allowNull: true,
    },

    citations: {
      type: DataTypes.JSONB,
      allowNull: true,
    },

    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'brand_mention',
    modelName: 'brand_mention',
    timestamps: false,
    underscored: true,
    indexes: [{ fields: ['id'] }],
  }
);

export { BrandMention };
