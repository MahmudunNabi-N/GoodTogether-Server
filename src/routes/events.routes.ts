import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  getEventById,
  getJoinedEvents,
  getMyEvents,
  getUpcomingEvents,
  joinEvent,
  updateEvent,
} from "../controllers/events.controller.js";
import { requireAuth } from "../middleware/require-auth.js";

export const eventsRouter = Router();

// Keep named routes above /:id so Express does not treat them as event IDs.
eventsRouter.get("/", getUpcomingEvents);
eventsRouter.get("/mine", requireAuth, getMyEvents);
eventsRouter.get("/joined", requireAuth, getJoinedEvents);
eventsRouter.post("/", requireAuth, createEvent);
eventsRouter.get("/:id", getEventById);
eventsRouter.patch("/:id", requireAuth, updateEvent);
eventsRouter.delete("/:id", requireAuth, deleteEvent);
eventsRouter.post("/:id/join", requireAuth, joinEvent);
