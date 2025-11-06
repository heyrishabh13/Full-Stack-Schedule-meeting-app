const express = require("express");
const db = require("./utils/db-connection");
const crypto = require("crypto");

//Models
require("./models");

const app = express();

db.sync({ force: true })
  .then(async () => {
    app.listen(3000, () => {
      console.log(`Server is running...`);
    });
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
  })
  .catch((err) => {
    console.log(err.message);
  });
