// @ts-check
import { compute } from "@prisma/composer-prisma-cloud";
import { postgres, dataContract } from "@prisma/composer-prisma-cloud/orm";
import nextjs from "@prisma/composer/nextjs";
import { type } from "arktype";
import { secretString } from "@prisma/composer/arktype";
import contractJson from "./prisma/contract.json" with { type: "json" };

/** @typedef {import("./prisma/contract").Contract} Contract */

/**
 * The Prisma ORM data contract the database and every query are typed by.
 * @type {import("@prisma/composer-prisma-cloud/orm").PostgresContract<Contract>}
 */
export const contract = dataContract(contractJson);

const input = type({
  cronSecret: secretString(),
});

/** The app's web service: the Next.js standalone build, wired to its database. */
export default compute({
  name: "web",
  deps: { db: postgres(contract) },
  input,
  build: nextjs({ module: import.meta.url, appDir: "." }),
});
