import jwt from "jsonwebtoken";

export const verifySession = (token) => {
    if (!token) return null;

    try {
        const session = jwt.verify(token, process.env.JWT_SECRET_KEY, { algorithms: ["HS256"] });
        if (typeof session.userId === "string" && /^[a-f0-9]{24}$/i.test(session.userId) &&
            Number.isFinite(session.exp)) {
            return session;
        }
    } catch (error) {
        if (!(error instanceof jwt.JsonWebTokenError)) throw error;
    }
    return null;
};

const isAuthenticated = (req, res, next) => {
    const session = verifySession(req.cookies?.token);
    if (!session) {
        return res.status(401).json({ message: "Session required. Please log in again." });
    }
    req.id = session.userId;
    next();
};

export default isAuthenticated;
