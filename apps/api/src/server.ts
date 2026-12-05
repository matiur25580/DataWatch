import mongoose from "mongoose";
import {app} from "./app.js";
import {env} from "./config/env.js";
async function start(){await mongoose.connect(env.MONGODB_URI);const server=app.listen(env.API_PORT,()=>process.stdout.write(`DataWatch API listening on ${env.API_PORT}\\n`));const shutdown=async()=>{server.close();await mongoose.disconnect();process.exit(0);};process.on("SIGINT",shutdown);process.on("SIGTERM",shutdown);}
start().catch(error=>{process.stderr.write(`Unable to start DataWatch API: ${error instanceof Error?error.message:"unknown error"}\\n`);process.exit(1);});
