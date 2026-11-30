import mongoose from "mongoose";

export const isDatabaseReady = () => mongoose.connection.readyState === 1;

const connectdb = () => mongoose.connect(process.env.MONGO_URI);

export default connectdb;
