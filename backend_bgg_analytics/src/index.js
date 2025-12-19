import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { registerRoutes } from "./routes/index.js";

dotenv.config();

const app = express();

app.use(express.json());
app.use(cors());

// Register all API routes
registerRoutes(app);

const port = Number(process.env.PORT ?? 5179);
app.listen(port, () => {
    console.log(`[server] listening on http://localhost:${port}`);
});
