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

  it("should require all fields for registration", async () => {
    const bcrypt = await import("bcrypt");

    const hashed = await bcrypt.default.hash("mypassword", 10);

    const res = await request(app)
      .post("/api/auth/register")
      .send({
        nom: "Doe",
        prenom: "John",
        hashed});

    const users = await User.find({ });
    expect(users.length).to.equal(0); // no user created

    expect(res.status).to.equal(400);
    expect(res.body).to.have.property("error");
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


    it("should refuse to login with wrong password", async () => {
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
            password: "wrongpassword",
            });

        expect(res.status).to.equal(401);
        expect(res.body).to.not.have.property("token");
    });

    it("should refuse to login with wrong email", async () => {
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
            email: "bob@wrong.com",
            password: "mypassword",
            });

        expect(res.status).to.equal(401);
        expect(res.body).to.not.have.property("token");
    });

    it("should refuse to login with missing field", async () => {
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
            });

        expect(res.status).to.equal(400);
        expect(res.body).to.not.have.property("token");
    });


    it("should return users list successfully", async () => {
        const bcrypt = await import("bcrypt");

        const hashed = await bcrypt.default.hash("mypassword", 10);
        await User.create({
            nom: "Tester",
            prenom: "Bob",
            email: "bob@example.com",
            password: hashed
        });

        const res = await request(app)
            .get("/api/auth/users");

        const users = res.body;
        expect(res.status).to.equal(200);
        expect(users).to.be.an("array");
        expect(users.length).to.equal(1);
        expect(users[0]).to.have.property("nom", "Tester");
        expect(users[0]).to.have.property("prenom", "Bob");
        expect(users[0]).to.have.property("email", "bob@example.com");
    });

});


