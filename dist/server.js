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
        const contentLikedCollection = db.collection("likes");
        // Test Route
        app.get("/", async (req, res) => {
            res.send("🚀 ICTBoost API is running...");
        });
        // Test DB Route
        app.get("/users", async (req, res) => {
            const users = await usersCollection.find().toArray();
            res.send(users);
        });
        // Get like analytics for a teacher's lessons
        app.get("/lesson/html/analytics", async (req, res) => {
            try {
                const { authorEmail } = req.query;
                if (!authorEmail) {
                    return res.status(400).send({
                        success: false,
                        message: "authorEmail is required.",
                    });
                }
                const lessons = await htmlCollection
                    .find({ authorEmail: authorEmail })
                    .sort({ _id: -1 })
                    .toArray();
                const lessonsWithLikes = await Promise.all(lessons.map(async (lesson) => {
                    const likeCount = await contentLikedCollection.countDocuments({
                        lessonId: lesson._id.toString(),
                    });
                    return {
                        _id: lesson._id,
                        title: lesson.title,
                        difficulty: lesson.difficulty,
                        likeCount,
                    };
                }));
                res.status(200).send({
                    success: true,
                    data: lessonsWithLikes,
                });
            }
            catch (error) {
                console.log(error);
                res.status(500).send({
                    success: false,
                    message: "Failed to fetch analytics.",
                });
            }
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
        // Toggle like on a lesson
        app.post("/lesson/html/like", async (req, res) => {
            try {
                const { lessonId, authorEmail, likedByEmail } = req.body;
                if (!lessonId || !authorEmail || !likedByEmail) {
                    return res.status(400).send({
                        success: false,
                        message: "lessonId, authorEmail, and likedByEmail are required.",
                    });
                }
                const existingLike = await contentLikedCollection.findOne({
                    lessonId,
                    likedByEmail,
                });
                if (existingLike) {
                    await contentLikedCollection.deleteOne({ _id: existingLike._id });
                    const likeCount = await contentLikedCollection.countDocuments({ lessonId });
                    return res.status(200).send({
                        success: true,
                        message: "Like removed.",
                        liked: false,
                        likeCount,
                    });
                }
                await contentLikedCollection.insertOne({
                    lessonId,
                    authorEmail,
                    likedByEmail,
                    createdAt: new Date(),
                });
                const likeCount = await contentLikedCollection.countDocuments({ lessonId });
                res.status(201).send({
                    success: true,
                    message: "Lesson liked!",
                    liked: true,
                    likeCount,
                });
            }
            catch (error) {
                console.log(error);
                res.status(500).send({
                    success: false,
                    message: "Failed to process like.",
                });
            }
        });
        // Get like count and user's like status
        app.get("/lesson/html/like/:lessonId", async (req, res) => {
            try {
                const { lessonId } = req.params;
                const { likedByEmail } = req.query;
                const likeCount = await contentLikedCollection.countDocuments({ lessonId });
                let liked = false;
                if (likedByEmail) {
                    const existing = await contentLikedCollection.findOne({
                        lessonId,
                        likedByEmail: likedByEmail,
                    });
                    liked = !!existing;
                }
                res.status(200).send({
                    success: true,
                    likeCount,
                    liked,
                });
            }
            catch (error) {
                console.log(error);
                res.status(500).send({
                    success: false,
                    message: "Failed to fetch likes.",
                });
            }
        });
        // Create HTML lesson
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
        // Get single HTML lesson by ID — MUST be last among /lesson/html routes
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
