"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const mongodb_1 = require("mongodb");
dotenv_1.default.config();
const app = (0, express_1.default)();
const port = process.env.PORT || 5000;
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// MongoDB
const client = new mongodb_1.MongoClient(process.env.MONGODB_URI);
async function startServer() {
    try {
        // Connect to MongoDB
        await client.connect();
        console.log("✅ Connected to MongoDB");
        // Select database
        const db = client.db("ict-boost");
        // Example collection
        const usersCollection = db.collection("user");
        const htmlCollection = db.collection("html");
        // Test Route
        app.get("/", async (req, res) => {
            res.send("🚀 ICTBoost API is running...");
        });
        // Test DB Route
        app.get("/users", async (req, res) => {
            const users = await usersCollection.find().toArray();
            res.send(users);
        });
        // Get HTML lessons by authorEmail
        app.get("/lesson/html", async (req, res) => {
            try {
                const { authorEmail } = req.query;
                const filter = {};
                if (authorEmail) {
                    filter.authorEmail = authorEmail;
                }
                const lessons = await htmlCollection.find(filter).sort({ _id: -1 }).toArray();
                res.status(200).send({
                    success: true,
                    data: lessons,
                });
            }
            catch (error) {
                console.log(error);
                res.status(500).send({
                    success: false,
                    message: "Failed to fetch HTML lessons.",
                });
            }
        });
        // Get single HTML lesson by ID
        app.get("/lesson/html/:id", async (req, res) => {
            try {
                const { ObjectId } = await import("mongodb");
                const lesson = await htmlCollection.findOne({ _id: new ObjectId(req.params.id) });
                if (!lesson) {
                    return res.status(404).send({
                        success: false,
                        message: "Lesson not found.",
                    });
                }
                res.status(200).send({
                    success: true,
                    data: lesson,
                });
            }
            catch (error) {
                console.log(error);
                res.status(500).send({
                    success: false,
                    message: "Failed to fetch lesson.",
                });
            }
        });
        // Html part
        app.post("/lesson/html", async (req, res) => {
            try {
                const lesson = req.body;
                const result = await htmlCollection.insertOne(lesson);
                res.status(201).send({
                    success: true,
                    message: "HTML lesson created successfully.",
                    insertedId: result.insertedId,
                });
            }
            catch (error) {
                console.log(error);
                res.status(500).send({
                    success: false,
                    message: "Failed to create HTML lesson.",
                });
            }
        });
        app.listen(port, () => {
            console.log(`🚀 Server is running on http://localhost:${port}`);
        });
    }
    catch (error) {
        console.log("❌ MongoDB Connection Failed");
        console.error(error);
    }
}
startServer();
