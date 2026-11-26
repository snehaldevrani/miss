const mongoose = require("mongoose");
let _mem = null;
module.exports = async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/packetplay";
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    console.log("MongoDB connected:", uri);
  } catch {
    console.log("MongoDB not reachable — starting in-memory server (first run downloads ~70 MB)...");
    const { MongoMemoryServer } = require("mongodb-memory-server");
    _mem = await MongoMemoryServer.create();
    await mongoose.connect(_mem.getUri());
    console.log("MongoDB (in-memory) ready");
  }
};
