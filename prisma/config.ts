import { defineConfig } from "prisma/config";

import * as dotenv from "dotenv";

// IMPORTANT: Load your .env.development file
dotenv.config({ path: ".env.development" });

export default defineConfig({
  schema: "prisma/schema.prisma",

  datasource: {
    url: process.env.DATABASE_URL!,
  },
});