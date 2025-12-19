import express from "express";
import { getGameService } from "../services/game.js";

const router = express.Router();

router.get("/details", async (req, res) => {
    try {
        const publisherId = req.query.publisherId;
        if (!publisherId || typeof publisherId !== "string") {
            return res.status(400).json({ error: "Missing publisherId (?publisherId=huch)" });
        }

        const gameService = getGameService();
        const result = await gameService.getGameDetailsForPublisher(publisherId);
        res.json(result);
    } catch (err) {
        console.log("[/api/games/details] error", err.message);
        
        if (err.message === "Missing publisherId") {
            return res.status(400).json({ error: err.message });
        }
        if (err.message === "Unknown publisherId") {
            return res.status(404).json({ error: err.message });
        }
        if (err.message.includes("No gameIdsSeed configured")) {
            return res.status(400).json({ error: err.message });
        }
        
        res.status(500).json({ error: err.message });
    }
});

export default router;
