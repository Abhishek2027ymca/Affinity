import express from "express";
import connectdb, { isDatabaseReady } from "./config/db.js";
import userRoute from "./Routes/userRoute.js";
import messageRoute from "./Routes/messageRoute.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import { app, frontendOrigin, server } from "./socket/socket.js";

const PORT = process.env.PORT || 8080;

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

const corsOption = {
    origin: frontendOrigin,
    credentials: true,
};
app.use(cors(corsOption));

app.get("/", (req, res) => {
    if (!isDatabaseReady()) {
        return res.status(503).json({ status: "unavailable", app: "Affinity" });
    }
    return res.status(200).json({ status: "ok", app: "Affinity" });
});

// Routes
app.use("/api/v1/user", userRoute);
app.use("/api/v1/message", messageRoute);

// Socket.IO lives in ./socket/socket.js, we only start the shared http server here
server.listen(PORT, () => {
    connectdb()
        .then(() => console.log("Database connected"))
        .catch((error) => console.error("Database connection failed:", error.name));
    console.log(`🚀 Server listening on port ${PORT}`);
});
