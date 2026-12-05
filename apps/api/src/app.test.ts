import {describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "./app.js";
describe("DataWatch API foundation",()=>{it("returns a service health response without requiring database connectivity",async()=>{const response=await request(app).get("/api/v1/health");expect(response.status).toBe(200);expect(response.body).toMatchObject({status:"ok",service:"datawatch-api"});});it("returns a consistent not found response",async()=>{const response=await request(app).get("/not-a-route");expect(response.status).toBe(404);expect(response.body.error.code).toBe("NOT_FOUND");});});
