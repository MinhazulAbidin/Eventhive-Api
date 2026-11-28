import { AppError } from "../../errors/app-errors";
import type { ICreateBooking } from "./booking.interface";
import { bookingRepository } from "./booking.repository";
import { pool } from "../../config/db";

const createBooking = async (
    payload: ICreateBooking,
    attendeeId: number
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const { event_id, tickets_booked } = payload;

        const event = await bookingRepository.getEventForBooking(
            event_id,
            client
        );

        if (!event) {
            throw new AppError("Event not found", 404);
        }

        if (event.organizer_id === attendeeId) {
            throw new AppError("You cannot book your own event", 403);
        }

        if (new Date(event.date).getTime() <= Date.now()) {
            throw new AppError("Event has already passed", 400);
        }

        if (event.available_seats < tickets_booked) {
            throw new AppError("Insufficient available seats for this event", 400);
        }

        const totalPrice = Number(event.price) * tickets_booked;

        const updatedEvent = await bookingRepository.updateAvailableSeats(
            event_id,
            tickets_booked,
            client
        );

        if (!updatedEvent) {
            throw new AppError("Insufficient available seats for this event", 400);
        }

        const result = await bookingRepository.createBooking(
            payload,
            attendeeId,
            totalPrice,
            client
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

const getUserBookings = async (attendeeId: number) => {
    const result = await bookingRepository.getOneUserBookings(attendeeId);

    return result;
};

const cancelBooking = async (
    bookingId: number,
    attendeeId: number
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const booking = await bookingRepository.getBookingForCancel(
            bookingId,
            client
        );

        if (!booking) {
            throw new AppError("Booking is not found", 404);
        }

        if (booking.attendee_id !== attendeeId) {
            throw new AppError(
                "You are not allowed to cancel this booking",
                403
            );
        }

        if (booking.status === "cancelled") {
            throw new AppError("Booking already cancelled", 409);
        }

        if (new Date(booking.date).getTime() <= Date.now()) {
            throw new AppError(
                "Cannot cancel booking after event has started",
                400
            );
        }

        const result = await bookingRepository.updateBookingStatus(
            bookingId,
            client
        );

        if (!result) {
            throw new AppError("Booking already cancelled", 409);
        }

        await bookingRepository.restoreAvailableSeats(
            booking.event_id,
            booking.tickets_booked,
            client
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
export const bookingService = {
    createBooking, getUserBookings, cancelBooking
};