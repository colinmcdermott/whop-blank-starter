import { execSync } from "child_process";

if (!process.env.DATABASE_URL) {
  console.log("Skipping db push: DATABASE_URL not set");
  process.exit(0);
}

try {
  execSync("prisma db push --skip-generate", { stdio: "inherit" });
} catch {
  console.error("Database push failed — check your DATABASE_URL");
  process.exit(1);
}
