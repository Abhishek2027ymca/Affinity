import "dotenv/config";
import { Server } from "socket.io";
import http from "http";
import express from "express";
import cookieParser from "cookie-parser";
import { verifySession } from "../middleware/isAuthenticated.js";

const app = express();
const server = http.createServer(app);
export const frontendOrigin = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, "");
const io = new Server(server, {
    cors: {
        origin: frontendOrigin,
        methods: ["GET", "POST"],
        credentials: true,
    },
    allowRequest: (req, callback) => {
        const { origin } = req.headers;
        callback(null, !origin || origin === frontendOrigin);
    },
});

io.engine.use(cookieParser());
io.use((socket, next) => {
    try {
        const session = verifySession(socket.request.cookies?.token);
        if (!session) return next(new Error("Session required"));
        socket.data.session = session;
        next();
    } catch (error) {
        next(error);
    }
});

const userSocketMap = new Map();

export const getReceiverSocketId = (receiverId) => userSocketMap.get(receiverId);

io.on("connection", (socket) => {
    const { userId, exp } = socket.data.session;
    const expiration = setTimeout(() => socket.disconnect(true), Math.max(0, exp * 1000 - Date.now()));
    userSocketMap.set(userId, socket.id);

    io.emit("getOnlineUsers", [...userSocketMap.keys()]);

    // typing indicator: relay straight to the other person
    socket.on("typing", (payload) => {
        const receiverSocketId = getReceiverSocketId(payload?.to);
        if (receiverSocketId) io.to(receiverSocketId).emit("typing", { from: userId });
    });

    socket.on("stopTyping", (payload) => {
        const receiverSocketId = getReceiverSocketId(payload?.to);
        if (receiverSocketId) io.to(receiverSocketId).emit("stopTyping", { from: userId });
    });

    socket.on("disconnect", () => {
        clearTimeout(expiration);
        // on a quick refresh the new socket connects before the old one disconnects,
        // so only remove the entry if it still belongs to *this* socket
        if (userSocketMap.get(userId) === socket.id) {
            userSocketMap.delete(userId);
        }
        io.emit("getOnlineUsers", [...userSocketMap.keys()]);
    });
});

export { app, io, server };
