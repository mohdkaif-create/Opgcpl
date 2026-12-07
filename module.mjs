// @ts-check
import { appRoot } from "@prisma/composer";
import { postgres } from "@prisma/composer-prisma-cloud/orm";
import { variable } from "@prisma/composer-prisma-cloud";
import service, { contract } from "./service.mjs";

export default appRoot("prisma-postgres-coral-prism", ({ provision }) => {
  const db = provision(postgres({ name: "db", contract, config: "./prisma.config.ts" }));
  const cronSecret = provision(variable.secret({ name: "CRON_SECRET" })); // Authorizes the scheduled Dhandera billing call to /api/cron/billing.
  provision(service, { deps: { db }, input: { cronSecret } });
});
