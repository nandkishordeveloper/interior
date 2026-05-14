import "dotenv/config";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";
import webRoutes from "./routes/web.js";
import { initDatabase, pool } from "./data/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = process.env.PORT || 3000;

await initDatabase();

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use("/admin/login", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: true,
  legacyHeaders: false
}));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(express.json({ limit: "2mb" }));

app.use("/", webRoutes);
app.use(express.static(path.join(__dirname, "public")));

let shuttingDown = false;
const shutdownOnStartupError = async (error) => {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  console.error(error);
  await pool.end();
  process.exit(1);
};

const server = app.listen(port, async (error) => {
  if (error) {
    await shutdownOnStartupError(error);
    return;
  }

  console.log(`SK2 Interior EJS app running at http://localhost:${port}`);
});

server.on("error", shutdownOnStartupError);
