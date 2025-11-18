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

  it("should get empty projects list", async () => {
    const res = await request(app)
      .get("/api/projects")
      .set("Authorization", `Bearer ${token}`);
      
    expect(res.status).to.equal(200);
    expect(res.body).to.be.an("array").that.is.empty;
  });

  it("should not allow access without token", async () => {
    const res = await request(app)      
      .get("/api/projects");
      
    expect(res.status).to.equal(401);
  });

  it("should not allow access with invalid token", async () => {
    const res = await request(app)
      .get("/api/projects")
      .set("Authorization", `Bearer invalidtoken`);
      
    expect(res.status).to.equal(401);
  });

  it("should need logged in user to create project", async () => {
    const res = await request(app)
      .post("/api/projects")
      .send({
        name: "Project Test",
        description: "A test project",
      });

    expect(res.status).to.equal(401);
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
    expect(res.body).to.have.property("description", "A test project");
  });

  it("should get projects list with one project", async () => {
    // create a project first
    await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Project Test",
        description: "A test project",
      });

    const res = await request(app)
      .get("/api/projects")
      .set("Authorization", `Bearer ${token}`);
      
    expect(res.status).to.equal(200);
    expect(res.body).to.be.an("array").with.lengthOf(1);
    expect(res.body[0]).to.have.property("nom", "Project Test");
  });

  it("should not create project with missing name", async () => {
    const res = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({
        description: "A test project without a name",
      });

    expect(res.status).to.equal(400);
    expect(res.body).to.have.property("error");
  });

  it("should not create project with empty name", async () => {
    const res = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "",
        description: "A test project with empty name",
      });

    expect(res.status).to.equal(400);
    expect(res.body).to.have.property("error");
  });

  it("should create multiple projects and retrieve them", async () => {
    const projectsData = [
      { name: "Project 1", description: "First project" },
      { name: "Project 2", description: "Second project" },
      { name: "Project 3", description: "Third project" },
    ];

    for (const proj of projectsData) {
      await request(app)
        .post("/api/projects")
        .set("Authorization", `Bearer ${token}`)
        .send(proj);
    }

    const res = await request(app)
      .get("/api/projects")
      .set("Authorization", `Bearer ${token}`);
      
    expect(res.status).to.equal(200);
    expect(res.body).to.be.an("array").with.lengthOf(3);
    const names = res.body.map(p => p.nom);
    expect(names).to.include.members(["Project 1", "Project 2", "Project 3"]);
  });

  it("should not create project with excessively long name", async () => {
    const longName = "A".repeat(300); // assuming max length is less than 300

    const res = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: longName,
        description: "Project with a very long name",
      });

    expect(res.status).to.equal(400);
    expect(res.body).to.have.property("error");
  });

  it("should not create project with non-string name", async () => {    
    const res = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: 12345,
        description: "Project with non-string name",
      });

    expect(res.status).to.equal(400);
    expect(res.body).to.have.property("error");
  });

  it("should not create project with non-string description", async () => {    
    const res = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Valid Name",
        description: 67890,
      });

    expect(res.status).to.equal(400);
    expect(res.body).to.have.property("error");
  });

  it("Developper can assign themselves to an unassigned task", async () => {
    // register developer user
    await request(app)
      .post('/api/auth/register')
      .send({ nom: 'Dev', prenom: 'D', email: 'dev@test.com', password: 'pass' });

    const loginDev = await request(app)
      .post('/api/auth/login')
      .send({ email: 'dev@test.com', password: 'pass' });
    const devToken = loginDev.body.token;

    // create a project as admin
    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'AssignProject', description: 'For assign test' });
    expect(projRes.status).to.equal(201);
    const projectId = projRes.body._id;

    // admin set own job to Product Owner so they can create US and tasks
    const setJob = await request(app)
      .patch(`/api/projects/${projectId}/set-job`)
      .set('Authorization', `Bearer ${token}`)
      .send({ job: 'Product Owner' });
    expect(setJob.status).to.equal(200);

    // create a user story as Product Owner
    const usRes = await request(app)
      .post(`/api/projects/${projectId}/issues`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'US for task', description: 'desc' });
    expect(usRes.status).to.equal(201);
    const issueId = usRes.body.issueId;

    // create a task for that US as Product Owner (admin)
    const taskRes = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Task to assign', description: 'taskdesc', userStoryId: issueId });
    expect(taskRes.status).to.equal(201);
    const taskId = taskRes.body.taskId;

    // admin adds developer as a member
    const addMember = await request(app)
      .post(`/api/projects/${projectId}/add-member`)
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'dev@test.com', role: 'Collaborateur' });
    expect(addMember.status).to.equal(200);

    // developer set their job to Developper
    const setDevJob = await request(app)
      .patch(`/api/projects/${projectId}/set-job`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ job: 'Developper' });
    expect(setDevJob.status).to.equal(200);

    // Attempt assign as admin (should be forbidden)
    const assignByAdmin = await request(app)
      .patch(`/api/projects/${projectId}/tasks/${taskId}/assign`)
      .set('Authorization', `Bearer ${token}`)
      .send();
    expect(assignByAdmin.status).to.equal(403);

    // Developer assigns themselves
    const assignRes = await request(app)
      .patch(`/api/projects/${projectId}/tasks/${taskId}/assign`)
      .set('Authorization', `Bearer ${devToken}`)
      .send();
    expect(assignRes.status).to.equal(200);
    expect(assignRes.body).to.have.property('developerId');
    expect(assignRes.body.developerId.email).to.equal('dev@test.com');

    // Developer cannot assign again (already assigned)
    const assignAgain = await request(app)
      .patch(`/api/projects/${projectId}/tasks/${taskId}/assign`)
      .set('Authorization', `Bearer ${devToken}`)
      .send();
    expect(assignAgain.status).to.equal(409);

    // Developer can unassign themselves
    const unassignRes = await request(app)
      .patch(`/api/projects/${projectId}/tasks/${taskId}/unassign`)
      .set('Authorization', `Bearer ${devToken}`)
      .send();
    expect(unassignRes.status).to.equal(200);
    expect(unassignRes.body.developerId).to.be.null;

    // After unassign, developer can assign again
    const reassignRes = await request(app)
      .patch(`/api/projects/${projectId}/tasks/${taskId}/assign`)
      .set('Authorization', `Bearer ${devToken}`)
      .send();
    expect(reassignRes.status).to.equal(200);
  });

});

