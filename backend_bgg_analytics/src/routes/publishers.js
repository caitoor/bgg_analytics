import express from "express";
import { getPublishersForApi } from "../config/publishers.js";

const router = express.Router();

router.get("/", (_req, res) => {
    res.json({
        publishers: getPublishersForApi()
    });
});

export default router;
