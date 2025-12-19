import express from "express";
import { getBggApiService } from "../services/bgg-api.js";

const router = express.Router();

router.get("/bgg-ping", async (_req, res) => {
    try {
        const apiService = getBggApiService();
        const result = await apiService.testConnection();
        
        if (result.ok) {
            res.json(result);
        } else {
            res.status(500).json(result);
        }
    } catch (e) {
        res.status(500).json({ ok: false, error: e.message });
    }
});

export default router;
