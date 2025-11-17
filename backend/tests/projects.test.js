import { expect } from "chai";
import request from "supertest";
import { createApp } from "../server.js";
import User from "../models/User.js";

let app;
let token;

describe("Projects API", () => {
  before(async () => {
    app = await createApp();
  });

  beforeEach(async () => {
    await User.deleteMany({});

    // create a user + login
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        nom: "Admin",
        prenom: "A",
        email: "admin@test.com",
        password: "pass",
      });

    const login = await request(app)
      .post("/api/auth/login")
      .send({
        email: "admin@test.com",
        password: "pass",
      });

    token = login.body.token;
  });

  it("should create a project", async () => {
    const res = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Project Test",
        description: "A test project",
      });

    expect(res.status).to.equal(201);
    expect(res.body).to.have.property("nom", "Project Test");
  });
});
