import "dotenv/config";

export const config = {
  port: parseInt(process.env.PORT || "1234"),
  jwtSecret: process.env.JWT_SECRET || "change-me-in-production",
  database: {
    connectionString: process.env.DATABASE_URL,
  },
};
