require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const app = express();
const port = 7003;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// MongoDB Connection
const uri = process.env.MONGO_CONNECTION_STRING;
if (!uri) {
    console.error("ERROR: MONGO_CONNECTION_STRING is not defined in .env file");
    process.exit(1);
}

mongoose.connect(uri, { dbName: "CMSC335_NASA" })
  .then(() => console.log("Connected to MongoDB Atlas (Database: CMSC335_NASA)"))
  .catch(err => console.error("Could not connect to MongoDB", err));

// Favorite Schema
const favoriteSchema = new mongoose.Schema({
  nasa_id: String,
  title: String,
  description: String,
  image_url: String,
  date_created: String,
  added_at: { type: Date, default: Date.now }
});

const Favorite = mongoose.model("Favorite", favoriteSchema);

// Routes for Favorites using express.Router()
const favoriteRouter = express.Router();

favoriteRouter.get("/", async (req, res) => {
  try {
    const favorites = await Favorite.find().sort({ added_at: -1 });
    res.render("favorites", { favorites });
  } catch (err) {
    res.status(500).send("Error fetching favorites");
  }
});

favoriteRouter.post("/add", async (req, res) => {
  try {
    const { nasa_id, title, description, image_url, date_created } = req.body;
    const existing = await Favorite.findOne({ nasa_id });
    if (existing) return res.status(400).json({ message: "Already in favorites" });

    const favorite = new Favorite({ nasa_id, title, description, image_url, date_created });
    await favorite.save();
    res.status(201).json({ message: "Added to favorites" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

favoriteRouter.delete("/remove/:id", async (req, res) => {
    try {
        await Favorite.findByIdAndDelete(req.params.id);
        res.json({ message: "Removed from favorites" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.use("/favorites", favoriteRouter);

// Main Routes
app.get("/", (req, res) => {
  res.render("index");
});

app.get("/api/search", async (req, res) => {
  const { q, start, end } = req.query;
  try {
    const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(q || "earth")}&year_start=${start}&year_end=${end}&media_type=image`;
    const response = await fetch(url);
    const data = await response.json();
    
    const items = data.collection.items.slice(0, 30).map(item => ({
      nasa_id: item.data[0].nasa_id,
      title: item.data[0].title,
      description: item.data[0].description,
      date_created: item.data[0].date_created,
      image_url: item.links ? item.links[0].href : null
    })).filter(item => item.image_url);

    res.json(items);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "NASA API Error" });
  }
});

app.listen(port, () => {
  console.log(`NASA System server running at http://localhost:${port}`);
});
