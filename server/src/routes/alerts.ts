import { Router } from "express";
import { getSql } from "../db.js";

export const alertRouter = Router();
const tokenPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

alertRouter.get("/alerts/unsubscribe/:token", (req, res) => {
  if (!tokenPattern.test(req.params.token ?? "")) {
    res.status(404).send("Invalid unsubscribe link.");
    return;
  }
  res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  res.type("html").send('<!doctype html><html lang="en"><title>Unsubscribe from Calibarate alerts</title><h1>Stop receiving price alerts?</h1><form method="post"><button>Unsubscribe</button></form></html>');
});

alertRouter.post("/alerts/unsubscribe/:token", async (req, res, next) => {
  const token = req.params.token ?? "";
  const sql = getSql();
  if (!tokenPattern.test(token) || !sql) {
    res.status(404).send("Unable to unsubscribe using this link.");
    return;
  }
  try {
    await sql`UPDATE reports SET price_alert_token = NULL WHERE price_alert_token = ${token}`;
    res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
    res.send("Price alerts are disabled for this report.");
  } catch (error) {
    next(error);
  }
});
