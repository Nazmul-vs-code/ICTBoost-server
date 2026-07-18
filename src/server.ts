import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { MongoClient } from "mongodb";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB
const client = new MongoClient(process.env.MONGODB_URI!);

async function startServer() {
  try {
    // Connect to MongoDB
    await client.connect();

    console.log("✅ Connected to MongoDB");

    // Select database
    const db = client.db("ict-boost");

    // Example collection
    const usersCollection = db.collection("user");

    // Test Route
    app.get("/", async (req: Request, res: Response) => {
      res.send("🚀 ICTBoost API is running...");
    });

    // Test DB Route
    app.get("/users", async (req: Request, res: Response) => {
      const users = await usersCollection.find().toArray();
      res.send(users);
    });

    app.listen(port, () => {
      console.log(`🚀 Server is running on http://localhost:${port}`);
    });
  } catch (error) {
    console.log("❌ MongoDB Connection Failed");
    console.error(error);
  }
}

startServer();