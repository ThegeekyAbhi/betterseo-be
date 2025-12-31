import {
  Model,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
  ForeignKey,
  NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/db';
import { User } from './user';
import { PromptRun } from './promptRun';

export enum LookupStatus {
  QUEUED = 'queued',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

class Lookup extends Model<
  InferAttributes<Lookup, { omit: 'promptRuns' }>,
  InferCreationAttributes<Lookup>
> {
  declare id: CreationOptional<string>;
  declare user_id: ForeignKey<User['id']>;

  declare category: string;
  declare brands: string[];

  declare status: CreationOptional<LookupStatus>;
  declare total_prompts: CreationOptional<number>;
  declare completed_prompts: CreationOptional<number>;

  declare results: CreationOptional<Record<string, any> | null>;
  declare error_message: CreationOptional<string | null>;

  declare created_at: CreationOptional<Date>;
  declare updated_at: CreationOptional<Date>;

  // 🔗 Associations (typed)
  declare promptRuns?: NonAttribute<PromptRun[]>;
}

Lookup.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },

    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },

    category: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    brands: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      allowNull: false,
    },

    status: {
      type: DataTypes.ENUM(
        LookupStatus.QUEUED,
        LookupStatus.PROCESSING,
        LookupStatus.COMPLETED,
        LookupStatus.FAILED
      ),
      allowNull: false,
      defaultValue: LookupStatus.QUEUED,
    },

    total_prompts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },

    completed_prompts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },

    results: {
      type: DataTypes.JSONB,
      allowNull: true,
    },

    error_message: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },

    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'lookup',
    modelName: 'lookup',
    timestamps: true,
    underscored: true,

    indexes: [{ fields: ['user_id'] }],
  }
);

export { Lookup };
