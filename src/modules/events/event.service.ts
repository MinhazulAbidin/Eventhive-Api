import { AppError } from "../../errors/app-errors";
import type { ICreateEvent, IUpdateEvent } from "./event.interface";
import { eventRepo } from "./event.repository";
import { pool } from "../../config/db";

const createEventIntoDb = async (
  payload: ICreateEvent,
  organizerId: number,
) => {
  if (!payload || typeof payload !== "object") {
    throw new AppError("Invalid event data", 400);
  }
  const requiredFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ] as const;

  for (const field of requiredFields) {
    if (
      payload[field] === undefined ||
      payload[field] === null ||
      payload[field] === ""
    ) {
      throw new AppError(`${field} is required`, 400);
    }
  }
  const { title, description, category, date, location, total_seats, price } =
    payload;

  if (
    typeof title !== "string" ||
    typeof description !== "string" ||
    typeof category !== "string" ||
    typeof location !== "string" ||
    !title.trim() ||
    !description.trim() ||
    !category.trim() ||
    !location.trim()
  ) {
    throw new AppError("Event text fields must be valid strings", 400);
  }

  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    throw new AppError("Total seats must be a positive integer", 400);
  }

  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    throw new AppError("Price cannot be negative", 400);
  }

  if (typeof date !== "string" || Number.isNaN(Date.parse(date))) {
    throw new AppError("Invalid event date", 400);
  }
  const result = await eventRepo.createEvent(payload, organizerId);
  return result;
};

const getAllEventsFromDb = async (search: string) => {
  const result = await eventRepo.getAllEvent(search);
  return result;
};

const getEventById = async (id: number) => {
  const result = await eventRepo.getSingleEvent(id);

  if (!result) {
    throw new AppError("Event not found", 404);
  }

  return result;
};

const checkEventOwner = async (id: number, organizerId: number) => {
  const event = await eventRepo.getEventOwner(id);
  if (!event) {
    throw new AppError("Event not found", 404);
  }

  if (event.organizer_id !== organizerId) {
    throw new AppError("You are not the owner of this event", 403);
  }
  return event;
};

const updateEventIntoDb = async (
  payload: IUpdateEvent,
  id: number,
  organizerId: number,
) => {
  const fields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  const isValidField = fields.some(
    (field) => payload[field as keyof IUpdateEvent] !== undefined,
  );

  if (!isValidField) {
    throw new AppError("At least one field is required to update event", 400);
  }

  await checkEventOwner(id, organizerId);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    let availableSeats: number | undefined;

    if (payload.price !== undefined) {
      if (!Number.isFinite(payload.price) || payload.price < 0) {
        throw new AppError("Price cannot be negative", 400);
      }
    }
    if (payload.total_seats !== undefined) {
      if (!Number.isInteger(payload.total_seats) || payload.total_seats <= 0) {
        throw new AppError("Total seats must be a positive integer", 400);
      }
      const sold = await eventRepo.getConfirmedTicketsCount(id, client);

      if (payload.total_seats < sold) {
        throw new AppError("Total seats cannot be less than sold tickets", 400);
      }

      availableSeats = payload.total_seats - sold;
    }

    const result = await eventRepo.updateEvent(
      payload,
      id,
      availableSeats,
      client,
    );

    await client.query("COMMIT");

    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const deleteEvent = async (id: number, organizerId: number) => {
  await checkEventOwner(id, organizerId);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const confirmedBookings = await eventRepo.getConfirmBookingCount(
      id,
      client,
    );

    if (confirmedBookings > 0) {
      throw new AppError("Cannot delete event with confirmed bookings", 400);
    }

    const result = await eventRepo.deleteEvent(id, client);

    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const eventService = {
  createEventIntoDb,
  getAllEventsFromDb,
  getEventById,
  checkEventOwner,
  updateEventIntoDb,
  deleteEvent,
};
