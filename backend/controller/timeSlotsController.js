const TimeSlot = require("../models/timeslots");
const Booking = require("../models/booking");

// GET /timeslots - Get list of time slots with available spots
const getAllTimeSlotsWithAvailableSpots = async (req, res) => {
  try {
    const slots = await TimeSlot.findAll({
      attributes: [
        "id",
        "time",
        "capacity",
        [sequelize.fn("COUNT", sequelize.col("Bookings.id")), "bookedCount"],
      ],
      include: [
        {
          model: Booking,
          attributes: [],
        },
      ],
      group: ["TimeSlot.id"],
    });

    const formatted = slots.map((slot) => ({
      time: slot.time,
      available: slot.capacity - (slot.dataValues.bookedCount || 0),
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch time slots" });
  }
};

module.exports = {
  getAllTimeSlotsWithAvailableSpots,
};
