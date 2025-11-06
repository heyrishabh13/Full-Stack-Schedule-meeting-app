// server.js - Backend for Meeting App using Express, Sequelize, and MySQL

const express = require("express");
const { Sequelize, DataTypes } = require("sequelize");
const crypto = require("crypto");
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();
const port = 3000;

app.use(bodyParser.json());
app.use(cors());

// Set up Sequelize with MySQL
const sequelize = new Sequelize("newdb", "root", "123456", {
  host: "localhost",
  dialect: "mysql",
  logging: false,
});

// Define Models
const TimeSlot = sequelize.define("TimeSlot", {
  time: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  capacity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  meetingLink: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});

const Booking = sequelize.define("Booking", {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
  },
});

Booking.belongsTo(TimeSlot);
TimeSlot.hasMany(Booking);

// Sync database (creates tables if they don't exist)
sequelize.sync({ force: false }).then(async () => {
  console.log("Database synced");
  // Seed some initial time slots if none exist (for demo purposes)
  const count = await TimeSlot.count();
  if (count === 0) {
    await TimeSlot.bulkCreate([
      { time: "2:00 PM", capacity: 4 },
      { time: "2:30 PM", capacity: 4 },
      { time: "3:00 PM", capacity: 6 }, // Assuming varying capacity based on image inference
      { time: "3:30 PM", capacity: 4 },
    ]);
    console.log("Initial time slots seeded");
  }
});

// Helper to generate random Google Meet-like link
function generateMeetLink() {
  const randomPart = () => crypto.randomBytes(2).toString("hex").slice(0, 3);
  return `https://meet.google.com/${randomPart()}-${randomPart()}-${randomPart()}`;
}

// GET /timeslots - Get list of time slots with available spots
app.get("/timeslots", async (req, res) => {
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
});

// POST /book - Book a meeting
app.post("/book", async (req, res) => {
  const { time, name, email } = req.body;

  if (!time || !name || !email) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const timeSlot = await TimeSlot.findOne({ where: { time } });

    if (!timeSlot) {
      return res.status(404).json({ error: "Time slot not found" });
    }

    const bookedCount = await Booking.count({
      where: { TimeSlotId: timeSlot.id },
    });

    if (bookedCount >= timeSlot.capacity) {
      return res
        .status(400)
        .json({ error: "No available spots in this time slot" });
    }

    // If no meeting link yet, generate one
    if (!timeSlot.meetingLink) {
      timeSlot.meetingLink = generateMeetLink();
      await timeSlot.save();
    }

    // Create booking
    const booking = await Booking.create({
      name,
      email,
      TimeSlotId: timeSlot.id,
    });

    res.json({
      message: "Booking successful",
      booking: {
        id: booking.id,
        name: booking.name,
        time: timeSlot.time,
        meetingLink: timeSlot.meetingLink,
      },
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to book meeting" });
  }
});

// GET /scheduled - Get list of scheduled meetings
app.get("/scheduled", async (req, res) => {
  try {
    const bookings = await Booking.findAll({
      include: [
        {
          model: TimeSlot,
          attributes: ["time", "meetingLink"],
        },
      ],
      order: [["id", "ASC"]],
    });

    const formatted = bookings.map((booking) => ({
      id: booking.id,
      greeting: `Hi ${booking.name},`,
      message: `Please join the meeting via this ${booking.TimeSlot.meetingLink} at ${booking.TimeSlot.time}.`,
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch scheduled meetings" });
  }
});

// DELETE /booking/:id - Cancel a booking
app.delete("/booking/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const booking = await Booking.findByPk(id);

    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    await booking.destroy();

    // Optional: If no bookings left in slot, could reset meetingLink, but skipping for simplicity

    res.json({ message: "Booking cancelled successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to cancel booking" });
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
