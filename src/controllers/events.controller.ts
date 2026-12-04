
import type { Request, Response } from "express";
import { z } from "zod";
import { getDatabase, ObjectId } from "../config/database.js";
import type { Document } from "mongodb";

const eventTypes = [
  "Cleanup",
  "Plantation",
  "Donation",
  "Food Drive",
  "Education",
  "Animal Welfare",
  "Other",
] as const;

const eventSchema = z.object({
  title: z.string().trim().min(5, "Title must contain at least 5 characters.").max(100),
  description: z.string().trim().min(20, "Description must contain at least 20 characters.").max(1500),
  eventType: z.enum(eventTypes),
  imageUrl: z.string().url("Enter a valid image URL.").refine((value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === "http:" || protocol === "https:";
    } catch {
      return false;
    }
  }, "Image URL must start with http:// or https://."),
  location: z.string().trim().min(3).max(160),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid event date."),
});

type EventInput = z.infer<typeof eventSchema>;

type EventDocument = Omit<EventInput, "eventDate"> & {
  eventDate: Date;
  createdByUserId: string;
  createdByEmail: string;
  createdByName: string;
  createdByImage: string | null;
  participantCount: number;
  createdAt: Date;
  updatedAt: Date;
} & Document;

function collections() {
  const db = getDatabase();

  return {
    events: db.collection<EventDocument>("events"),
    participants: db.collection("event_participants"),
  };
}

function parseEvent(
  body: unknown
): { data?: EventInput; errors?: string[] } {
  const parsed = eventSchema.safeParse(body);

  if (!parsed.success) {
    return {
      errors: parsed.error.issues.map((issue) => issue.message),
    };
  }

  const date = new Date(`${parsed.data.eventDate}T00:00:00.000Z`);

  const normalizedDate = Number.isNaN(date.getTime())
    ? ""
    : date.toISOString().slice(0, 10);

  if (
    normalizedDate !== parsed.data.eventDate ||
    date.getTime() <= Date.now()
  ) {
    return {
      errors: [
        "Event date must be a future date. Please choose a later day.",
      ],
    };
  }

  return { data: parsed.data };
}

function serializeEvent<T extends Record<string, any>>(event: T) {
  const {
    createdByEmail: privateEmail,
    ...publicEvent
  } = event as T & { createdByEmail?: string };

  void privateEmail;

  return {
    ...publicEvent,
    _id: event._id?.toString(),
    eventDate:
      event.eventDate instanceof Date
        ? event.eventDate.toISOString()
        : event.eventDate,
    createdAt:
      event.createdAt instanceof Date
        ? event.createdAt.toISOString()
        : event.createdAt,
    updatedAt:
      event.updatedAt instanceof Date
        ? event.updatedAt.toISOString()
        : event.updatedAt,
  };
}

export async function getUpcomingEvents(
  req: Request,
  res: Response
): Promise<void> {
  const { events } = collections();

  const requestedLimit = Number(req.query.limit);

  const limit =
    Number.isFinite(requestedLimit) && requestedLimit > 0
      ? Math.min(Math.floor(requestedLimit), 100)
      : 100;

  const cursor = events
    .find({ eventDate: { $gt: new Date() } })
    .sort({ eventDate: 1 });

  const results =
    requestedLimit > 0 && Number.isFinite(requestedLimit)
      ? await cursor.limit(limit).toArray()
      : await cursor.toArray();

  res.json({
    success: true,
    data: results.map(serializeEvent),
  });
}

export async function getEventById(
  req: Request,
  res: Response
): Promise<void> {
  const eventId = req.params.id;

  if (
    typeof eventId !== "string" ||
    !ObjectId.isValid(eventId)
  ) {
    res.status(400).json({
      success: false,
      message: "This event link is not valid.",
    });
    return;
  }

  const { events } = collections();

  const event = await events.findOne({
    _id: new ObjectId(eventId),
  });

  if (!event) {
    res.status(404).json({
      success: false,
      message: "This event could not be found.",
    });
    return;
  }

  res.json({
    success: true,
    data: serializeEvent(event),
  });
}

export async function createEvent(
  req: Request,
  res: Response
): Promise<void> {
  const parsed = parseEvent(req.body);

  if (!parsed.data) {
    res.status(400).json({
      success: false,
      message:
        parsed.errors?.[0] ??
        "Please check the event details.",
    });
    return;
  }

  const user = req.authUser!;
  const now = new Date();

  const document: EventDocument = {
    ...parsed.data,
    eventDate: new Date(
      `${parsed.data.eventDate}T00:00:00.000Z`
    ),
    createdByUserId: user.id,
    createdByEmail: user.email,
    createdByName:
      user.name ||
      user.email.split("@")[0] ||
      "Community member",
    createdByImage: user.image ?? null,
    participantCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  const { events } = collections();

  const result = await events.insertOne(document);

  res.status(201).json({
    success: true,
    message:
      "Your event is live. Thanks for bringing people together!",
    data: serializeEvent({
      ...document,
      _id: result.insertedId,
    }),
  });
}

export async function getMyEvents(
  req: Request,
  res: Response
): Promise<void> {
  const { events } = collections();

  const results = await events
    .find({
      createdByUserId: req.authUser!.id,
    })
    .sort({ createdAt: -1 })
    .toArray();

  res.json({
    success: true,
    data: results.map(serializeEvent),
  });
}

export async function updateEvent(
  req: Request,
  res: Response
): Promise<void> {
  const eventId = req.params.id;

  if (
    typeof eventId !== "string" ||
    !ObjectId.isValid(eventId)
  ) {
    res.status(400).json({
      success: false,
      message: "This event link is not valid.",
    });
    return;
  }

  const parsed = parseEvent(req.body);

  if (!parsed.data) {
    res.status(400).json({
      success: false,
      message:
        parsed.errors?.[0] ??
        "Please check the event details.",
    });
    return;
  }

  const { events } = collections();

  const id = new ObjectId(eventId);

  const existing = await events.findOne({ _id: id });

  if (!existing) {
    res.status(404).json({
      success: false,
      message: "This event could not be found.",
    });
    return;
  }

  if (existing.createdByUserId !== req.authUser!.id) {
    res.status(403).json({
      success: false,
      message: "You can only edit events you created.",
    });
    return;
  }

  await events.updateOne(
    {
      _id: id,
      createdByUserId: req.authUser!.id,
    },
    {
      $set: {
        ...parsed.data,
        eventDate: new Date(
          `${parsed.data.eventDate}T00:00:00.000Z`
        ),
        updatedAt: new Date(),
      },
    }
  );

  const updated = await events.findOne({ _id: id });

  res.json({
    success: true,
    message: "Your event has been updated.",
    data: updated ? serializeEvent(updated) : null,
  });
}

export async function deleteEvent(
  req: Request,
  res: Response
): Promise<void> {
  const eventId = req.params.id;

  if (
    typeof eventId !== "string" ||
    !ObjectId.isValid(eventId)
  ) {
    res.status(400).json({
      success: false,
      message: "This event link is not valid.",
    });
    return;
  }

  const { events, participants } = collections();

  const id = new ObjectId(eventId);

  const existing = await events.findOne({ _id: id });

  if (!existing) {
    res.status(404).json({
      success: false,
      message: "This event could not be found.",
    });
    return;
  }

  if (existing.createdByUserId !== req.authUser!.id) {
    res.status(403).json({
      success: false,
      message: "You can only delete events you created.",
    });
    return;
  }

  await events.deleteOne({
    _id: id,
    createdByUserId: req.authUser!.id,
  });

  await participants.deleteMany({
    eventId: id,
  });

  res.json({
    success: true,
    message: "The event and its registrations have been removed.",
  });
}

export async function joinEvent(
  req: Request,
  res: Response
): Promise<void> {
  const eventId = req.params.id;

  if (
    typeof eventId !== "string" ||
    !ObjectId.isValid(eventId)
  ) {
    res.status(400).json({
      success: false,
      message: "This event link is not valid.",
    });
    return;
  }

  const user = req.authUser!;

  const { events, participants } = collections();

  const id = new ObjectId(eventId);

  const event = await events.findOne({
    _id: id,
    eventDate: { $gt: new Date() },
  });

  if (!event) {
    res.status(404).json({
      success: false,
      message: "This event is no longer available to join.",
    });
    return;
  }

  try {
    await participants.insertOne({
      eventId: id,
      userId: user.id,
      userEmail: user.email,
      userName:
        user.name || user.email.split("@")[0],
      userImage: user.image ?? null,
      joinedAt: new Date(),
    });

    await events.updateOne(
      { _id: id },
      {
        $inc: { participantCount: 1 },
        $set: { updatedAt: new Date() },
      }
    );
  } catch (error: any) {
    if (error?.code === 11000) {
      res.status(409).json({
        success: false,
        message: "You have already joined this event.",
      });
      return;
    }

    throw error;
  }

  res.status(201).json({
    success: true,
    message:
      "You are in! Thanks for showing up for your community.",
  });
}

export async function getJoinedEvents(
  req: Request,
  res: Response
): Promise<void> {
  const { participants } = collections();

  const joined = await participants
    .aggregate([
      {
        $match: {
          userId: req.authUser!.id,
        },
      },
      {
        $lookup: {
          from: "events",
          localField: "eventId",
          foreignField: "_id",
          as: "event",
        },
      },
      {
        $unwind: "$event",
      },
      {
        $sort: {
          "event.eventDate": 1,
        },
      },
      {
        $project: {
          _id: 0,
          joinedAt: 1,
          event: 1,
        },
      },
    ])
    .toArray();

  const data = joined.map((entry: any) => ({
    ...serializeEvent(entry.event),
    joinedAt:
      entry.joinedAt instanceof Date
        ? entry.joinedAt.toISOString()
        : entry.joinedAt,
  }));

  res.json({
    success: true,
    data,
  });
}
