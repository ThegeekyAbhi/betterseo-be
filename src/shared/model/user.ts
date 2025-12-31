import {
  Model,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
} from 'sequelize';
import { sequelize } from '../config/db';

export enum AuthProvider {
  EMAIL = 'email',
  GOOGLE = 'google',
  MICROSOFT = 'microsoft',
}

class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<string>;
  declare email: string;
  declare password: CreationOptional<string | null>;
  declare firstName: CreationOptional<string | null>;
  declare lastName: CreationOptional<string | null>;
  declare auth_provider: AuthProvider;
  declare created_at: CreationOptional<Date>;
}

User.init(
  {
    id: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },

    email: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
    },

    password: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    firstName: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    lastName: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    auth_provider: {
      type: DataTypes.ENUM(
        AuthProvider.EMAIL,
        AuthProvider.GOOGLE,
        AuthProvider.MICROSOFT
      ),
      allowNull: false,
    },

    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: 'user',
    tableName: 'users',
    timestamps: false,
    underscored: true,

    indexes: [
      {
        fields: ['id'],
      },
      {
        fields: ['email'],
      },
    ],
  }
);

export { User };
