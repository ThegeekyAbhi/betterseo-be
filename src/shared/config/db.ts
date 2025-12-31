import 'dotenv/config';
import { Sequelize } from 'sequelize';

const { PG_CONNECTION_STRING } = process.env;
if (!PG_CONNECTION_STRING) {
  throw new Error('No postgres Connection string found');
}

const sequelize = new Sequelize(PG_CONNECTION_STRING!, {
  dialect: 'postgres',
  define: {
    freezeTableName: true,
  },
  logging: false,
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: true,
    },
  },
  pool: {
    max: 250,
    min: 0,
    idle: 10000,
    acquire: 600000,
  },
});

const connectDb = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    console.log('Db Connected succesfully');
  } catch (error) {
    console.error(`Unable to connect to the  database: `, error);
    process.exit(1);
  }
};

export { connectDb, sequelize };
