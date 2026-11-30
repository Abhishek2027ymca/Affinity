import assert from "node:assert/strict";
import { once } from "node:events";
import { after, test } from "node:test";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { io as createClient } from "socket.io-client";

process.env.PORT = "0";
process.env.JWT_SECRET_KEY = "test-session-secret";
process.env.MONGO_URI = "mongodb://127.0.0.1:1/affinity_test?serverSelectionTimeoutMS=250";
process.env.FRONTEND_URL = "http://localhost:3000/";

const { io, server } = await import("../socket/socket.js");
await import("../index.js");
if (!server.listening) await once(server, "listening");
const url = `http://127.0.0.1:${server.address().port}`;

after(async () => {
    await io.close();
    await mongoose.disconnect();
});

test("readiness returns 503 when MongoDB is unavailable", async () => {
    const response = await fetch(url);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { status: "unavailable", app: "Affinity" });
});

test("the protected HTTP API requires a session cookie", async () => {
    const response = await fetch(`${url}/api/v1/user/`);
    assert.equal(response.status, 401);
});

test("Socket.IO requires a session cookie", { timeout: 3000 }, async (t) => {
    const client = createClient(url, { autoConnect: false, reconnection: false });
    t.after(() => client.close());
    const rejected = new Promise((resolve) => client.once("connect_error", resolve));
    client.connect();
    assert.equal((await rejected).message, "Session required");
});

test("Socket.IO registers presence for the authenticated account", { timeout: 3000 }, async (t) => {
    const userId = "507f1f77bcf86cd799439011";
    const token = jwt.sign({ userId }, process.env.JWT_SECRET_KEY, { expiresIn: "1m" });
    const client = createClient(url, {
        autoConnect: false,
        reconnection: false,
        extraHeaders: { Cookie: `token=${token}`, Origin: "http://localhost:3000" },
    });
    t.after(() => client.close());
    const presence = new Promise((resolve, reject) => {
        client.once("getOnlineUsers", resolve);
        client.once("connect_error", reject);
    });
    client.connect();
    assert.deepEqual(await presence, [userId]);
});
