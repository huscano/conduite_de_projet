import { expect } from "chai";
import request from "supertest";
import { createApp } from "../server.js";
import User from "../models/User.js";

let app;

describe("Auth API", () => {
  before(async () => {
    app = await createApp();
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  it("should register a new user", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        nom: "Doe",
        prenom: "John",
        email: "john@example.com",
        password: "secret",
      });

    expect(res.status).to.equal(201);
    expect(res.body).to.have.property("message");
    expect(res.body.user.email).to.equal("john@example.com");

    const user = await User.findOne({ email: "john@example.com" });
    expect(user).to.exist;
  });

  it("should refuse duplicate email", async () => {
    await User.create({
      nom: "Test",
      prenom: "User",
      email: "dup@example.com",
      password: "hashed",
    });

    const res = await request(app)
      .post("/api/auth/register")
      .send({
        nom: "Test2",
        prenom: "User2",
        email: "dup@example.com",
        password: "123",
      });

    expect(res.status).to.equal(409);
  });

  it("should login successfully", async () => {
    const bcrypt = await import("bcrypt");

    const hashed = await bcrypt.default.hash("mypassword", 10);

    await User.create({
        nom: "Tester",
        prenom: "Bob",
        email: "bob@example.com",
        password: hashed
    });

    const res = await request(app)
        .post("/api/auth/login")
        .send({
        email: "bob@example.com",
        password: "mypassword",
        });

    expect(res.status).to.equal(200);
    expect(res.body).to.have.property("token");
    });

});



