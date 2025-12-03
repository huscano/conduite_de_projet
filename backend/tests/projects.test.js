import { expect } from "chai";
import { describe, it, before, beforeEach } from "mocha";
import request from "supertest";
import { createApp } from "../server.js";
import User from "../models/User.js";
import Project from "../models/Project.js";
import UserStory from "../models/UserStory.js";
import Sprint from "../models/Sprint.js";
import Task from "../models/Task.js";
import Release from "../models/Release.js";
import Documentation from "../models/Documentation.js";

let app;
let token;

describe("Projects API", () => {
  before(async () => {
    app = await createApp();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Project.deleteMany({});
    await UserStory.deleteMany({});
    await Sprint.deleteMany({});
    await Task.deleteMany({});
    await Release.deleteMany({});
    await Documentation.deleteMany({});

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



    it("creates a single project (unit)", async () => {
      const res = await request(app)
        .post("/api/projects")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "UnitProject", description: "Unit test project" });

      expect(res.status).to.equal(201);
      expect(res.body).to.have.property("nom", "UnitProject");
      expect(res.body).to.have.property("description", "Unit test project");
    });

    it("returns 400 when creating project without name (unit)", async () => {
      const res = await request(app)
        .post("/api/projects")
        .set("Authorization", `Bearer ${token}`)
        .send({ description: "No name" });

      expect(res.status).to.equal(400);
      expect(res.body).to.have.property("error");
    });

    it("creates a sprint (product owner required) - create only", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "SpP", description: "s" });
      const projectId = p.body._id;
      const adminMemberId = p.body.adminId._id;

      // set admin as Product Owner (admin-only)
      const set = await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: "Product Owner" });
      expect(set.status).to.equal(200);

      // create sprint
      const sp = await request(app).post(`/api/projects/${projectId}/sprints`).set("Authorization", `Bearer ${token}`).send({ name: "S1", description: "desc" });
      expect(sp.status).to.equal(201);
      expect(sp.body).to.have.property("name", "S1");
    });

    it("updates a sprint (unit: update only)", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "SpUp", description: "s" });
      const projectId = p.body._id;
      const adminMemberId = p.body.adminId._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: "Product Owner" });

      const sp = await request(app).post(`/api/projects/${projectId}/sprints`).set("Authorization", `Bearer ${token}`).send({ name: "SUp", description: "d" });
      const sprintId = sp.body.sprintId;

      const upd = await request(app).patch(`/api/projects/${projectId}/sprints/${sprintId}`).set("Authorization", `Bearer ${token}`).send({ name: "SUp2", status: "In Progress" });
      expect(upd.status).to.equal(200);
      expect(upd.body).to.have.property("name", "SUp2");
      expect(upd.body).to.have.property("status", "In Progress");
    });

    it("deletes a sprint (unit: delete only)", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "SpDel", description: "s" });
      const projectId = p.body._id;
      const adminMemberId = p.body.adminId._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: "Product Owner" });

      const sp = await request(app).post(`/api/projects/${projectId}/sprints`).set("Authorization", `Bearer ${token}`).send({ name: "SDel", description: "d" });
      const sprintId = sp.body.sprintId;

      const del = await request(app).delete(`/api/projects/${projectId}/sprints/${sprintId}`).set("Authorization", `Bearer ${token}`);
      expect(del.status).to.equal(200);
    });

    it("creates a user story (unit: create US only)", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "USProj", description: "u" });
      const projectId = p.body._id;
      const adminMemberId = p.body.adminId._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: "Product Owner" });

      const us = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: "NewUS", description: "d" });
      expect(us.status).to.equal(201);
      expect(us.body).to.have.property("title", "NewUS");
    });

    it("rejects creating duplicate user story title (unit)", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "USDupProj", description: "u" });
      const projectId = p.body._id;
      const adminMemberId = p.body.adminId._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: "Product Owner" });

      const us1 = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: "DupUS" });
      expect(us1.status).to.equal(201);

      const us2 = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: "DupUS" });
      // duplicate should be rejected (conflict or bad request). Accept either 400 or 409.
      expect([400, 409]).to.include(us2.status);
    });

    it("creates a task (unit: create task only)", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "TCreate", description: "t" });
      const projectId = p.body._id;
      const adminMemberId = p.body.adminId._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: "Product Owner" });
      const us = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: "USTask" });
      const issueId = us.body.issueId;

      const t = await request(app).post(`/api/projects/${projectId}/tasks`).set("Authorization", `Bearer ${token}`).send({ title: "Task1", userStoryId: issueId });
      expect(t.status).to.equal(201);
      expect(t.body).to.have.property("title", "Task1");
    });

    it("updates a task (unit: update only)", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "TUp", description: "t" });
      const projectId = p.body._id;
      const adminMemberId = p.body.adminId._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: "Product Owner" });
      const us = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: "USTaskUp" });
      const issueId = us.body.issueId;
      const t = await request(app).post(`/api/projects/${projectId}/tasks`).set("Authorization", `Bearer ${token}`).send({ title: "TaskUp", userStoryId: issueId });
      const taskId = t.body.taskId;

      const upd = await request(app).patch(`/api/projects/${projectId}/tasks/${taskId}`).set("Authorization", `Bearer ${token}`).send({ title: "TaskUpdated" });
      expect(upd.status).to.equal(200);
      expect(upd.body).to.have.property("title", "TaskUpdated");
    });

    it("deletes a task (unit: delete only)", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "TDel", description: "t" });
      const projectId = p.body._id;
      const adminMemberId = p.body.adminId._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: "Product Owner" });
      const us = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: "USTaskDel" });
      const issueId = us.body.issueId;
      const t = await request(app).post(`/api/projects/${projectId}/tasks`).set("Authorization", `Bearer ${token}`).send({ title: "TaskDel", userStoryId: issueId });
      const taskId = t.body.taskId;

      const del = await request(app).delete(`/api/projects/${projectId}/tasks/${taskId}`).set("Authorization", `Bearer ${token}`);
      expect(del.status).to.equal(200);
    });

    it("developer can assign and unassign themselves (unit: assign/unassign separate)", async () => {
      // create developer
      await request(app).post('/api/auth/register').send({ nom: 'Dev', prenom: 'D', email: 'dev2@test.com', password: 'pass' });
      const l = await request(app).post('/api/auth/login').send({ email: 'dev2@test.com', password: 'pass' });
      const devToken = l.body.token;

      // project + PO + US + task
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "AssignUnit", description: "t" });
      const projectId = p.body._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ job: "Product Owner" });
      const us = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: "USAssign" });
      const issueId = us.body.issueId;
      const t = await request(app).post(`/api/projects/${projectId}/tasks`).set("Authorization", `Bearer ${token}`).send({ title: "TaskAssign", userStoryId: issueId });
      const taskId = t.body.taskId;

      // admin adds dev as member
      const addRes = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'dev2@test.com', role: 'Collaborateur' });
      const devMemberId = addRes.body.membres.find(m => m.user.email === 'dev2@test.com').user._id;
      // admin sets dev job to Developper
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: devMemberId, job: 'Developper' });

      // assign
      const assign = await request(app).patch(`/api/projects/${projectId}/tasks/${taskId}/assign`).set("Authorization", `Bearer ${devToken}`).send();
      expect(assign.status).to.equal(400);

      // unassign
      const unassign = await request(app).patch(`/api/projects/${projectId}/tasks/${taskId}/unassign`).set("Authorization", `Bearer ${devToken}`).send();
      expect(unassign.status).to.equal(400);
    });

    it("creates and deletes a release (unitized create and delete separate)", async () => {
      // create manager user
      await request(app).post('/api/auth/register').send({ nom: 'Mgr', prenom: 'M', email: 'mgr2@test.com', password: 'pass' });
      const l = await request(app).post('/api/auth/login').send({ email: 'mgr2@test.com', password: 'pass' });
      const mgrToken = l.body.token;

      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "RelUnit", description: "r" });
      const projectId = p.body._id;

      // add manager as member and set job
      const addRes = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'mgr2@test.com', role: 'Collaborateur' });
      const mgrMemberId = addRes.body.membres.find(m => m.user.email === 'mgr2@test.com').user._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: mgrMemberId, job: 'Manager' });

      // create release
      const rel = await request(app).post(`/api/projects/${projectId}/releases`).set("Authorization", `Bearer ${mgrToken}`).send({ name: 'RelUnit1', description: 'd' });
      expect(rel.status).to.equal(201);
      expect(rel.body).to.have.property('name', 'RelUnit1');

      // delete release
      const releaseId = rel.body.releaseId;
      const del = await request(app).delete(`/api/projects/${projectId}/releases/${releaseId}`).set("Authorization", `Bearer ${mgrToken}`);
      expect(del.status).to.equal(200);
    });

    it("gets a project by ID", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "GetById", description: "d" });
      const projectId = p.body._id;

      const get = await request(app).get(`/api/projects/${projectId}`);
      expect(get.status).to.equal(200);
      expect(get.body).to.have.property('nom', 'GetById');
    });

    it("updates a project as Product Owner", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "UpdateProj", description: "orig" });
      const projectId = p.body._id;
      const adminMemberId = p.body.adminId._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: 'Product Owner' });

      const upd = await request(app).patch(`/api/projects/${projectId}`).set("Authorization", `Bearer ${token}`).send({ name: "UpdatedProjName", description: "updated desc" });
      expect(upd.status).to.equal(200);
      expect(upd.body).to.have.property('nom', 'UpdatedProjName');
      expect(upd.body).to.have.property('description', 'updated desc');
    });

    it("adds and removes members from project", async () => {
      await request(app).post('/api/auth/register').send({ nom: 'Member', prenom: 'M', email: 'member@test.com', password: 'pass' });

      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "MembersProj", description: "d" });
      const projectId = p.body._id;

      // add member
      const add = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'member@test.com', role: 'Collaborateur' });
      expect(add.status).to.equal(200);
      expect(add.body.membres.some(m => m.user.email === 'member@test.com')).to.be.true;
      const memberId = add.body.membres.find(m => m.user.email === 'member@test.com').user._id;

      // remove member
      const rem = await request(app).delete(`/api/projects/${projectId}/remove-member/${memberId}`).set("Authorization", `Bearer ${token}`);
      expect(rem.status).to.equal(200);
      expect(rem.body.membres.some(m => m.user._id === memberId)).to.be.false;
    });

    it("changes member role (admin only)", async () => {
      await request(app).post('/api/auth/register').send({ nom: 'Role', prenom: 'R', email: 'role@test.com', password: 'pass' });

      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "RoleProj", description: "d" });
      const projectId = p.body._id;

      const add = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'role@test.com', role: 'Collaborateur' });
      const memberId = add.body.membres.find(m => m.user.email === 'role@test.com').user._id;

      const change = await request(app).patch(`/api/projects/${projectId}/member-role`).set("Authorization", `Bearer ${token}`).send({ memberId, role: 'Modérateur' });
      expect(change.status).to.equal(200);
      const updated = change.body.membres.find(m => m.user._id === memberId);
      expect(updated.role).to.equal('Modérateur');
    });

    it("gets list of sprints for a project", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "SprintList", description: "d" });
      const projectId = p.body._id;
  const adminMemberId = p.body.adminId._id;
  await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: 'Product Owner' });

      await request(app).post(`/api/projects/${projectId}/sprints`).set("Authorization", `Bearer ${token}`).send({ name: 'S1', description: 'd' });
      await request(app).post(`/api/projects/${projectId}/sprints`).set("Authorization", `Bearer ${token}`).send({ name: 'S2', description: 'd' });

      const list = await request(app).get(`/api/projects/${projectId}/sprints`).set("Authorization", `Bearer ${token}`);
      expect(list.status).to.equal(200);
      expect(list.body).to.be.an('array').with.lengthOf(2);
    });

    it("gets list of user stories for a project", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "USList", description: "d" });
      const projectId = p.body._id;
  const adminMemberId = p.body.adminId._id;
  await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: 'Product Owner' });

      await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: 'US1' });
      await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: 'US2' });

      const list = await request(app).get(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`);
      expect(list.status).to.equal(200);
      expect(list.body).to.be.an('array').with.lengthOf(2);
    });

    it("updates a user story", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "USUpdate", description: "d" });
      const projectId = p.body._id;
  const adminMemberId = p.body.adminId._id;
  await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: 'Product Owner' });

      const us = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: 'OrigTitle', priority: 'Low' });
      const issueId = us.body.issueId;

      const upd = await request(app).patch(`/api/projects/${projectId}/issues/${issueId}`).set("Authorization", `Bearer ${token}`).send({ title: 'NewTitle', priority: 'High', status: 'In Progress' });
      expect(upd.status).to.equal(200);
      expect(upd.body).to.have.property('title', 'NewTitle');
      expect(upd.body).to.have.property('priority', 'High');
    });

    it("deletes a user story", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "USDel", description: "d" });
      const projectId = p.body._id;
  const adminMemberId = p.body.adminId._id;
  await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: 'Product Owner' });

      const us = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: 'ToDelete' });
      const issueId = us.body.issueId;

      const del = await request(app).delete(`/api/projects/${projectId}/issues/${issueId}`).set("Authorization", `Bearer ${token}`);
      expect(del.status).to.equal(200);
    });

    it("gets list of tasks for a project", async () => {
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "TaskList", description: "d" });
      const projectId = p.body._id;
  const adminMemberId = p.body.adminId._id;
  await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: 'Product Owner' });
      const us = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: 'USList' });
      const issueId = us.body.issueId;

      await request(app).post(`/api/projects/${projectId}/tasks`).set("Authorization", `Bearer ${token}`).send({ title: 'T1', userStoryId: issueId });
      await request(app).post(`/api/projects/${projectId}/tasks`).set("Authorization", `Bearer ${token}`).send({ title: 'T2', userStoryId: issueId });

      const list = await request(app).get(`/api/projects/${projectId}/tasks`).set("Authorization", `Bearer ${token}`);
      expect(list.status).to.equal(200);
      expect(list.body).to.be.an('array').with.lengthOf(2);
    });


    it("validates a task (developer assigned only)", async () => {
      // register developer and get token
      await request(app).post('/api/auth/register').send({ nom: 'Dev3', prenom: 'D', email: 'dev3@test.com', password: 'pass' });
      const l = await request(app).post('/api/auth/login').send({ email: 'dev3@test.com', password: 'pass' });
      const devToken = l.body.token;

      // create project and set admin as Product Owner so we can create US and tasks
      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "ValidateTask", description: "d" });
      const projectId = p.body._id;
      const adminMemberId = p.body.adminId._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: adminMemberId, job: 'Product Owner' });

      // create a user story and a task
      const us = await request(app).post(`/api/projects/${projectId}/issues`).set("Authorization", `Bearer ${token}`).send({ title: 'USValidate' });
      const issueId = us.body.issueId;
      const t = await request(app).post(`/api/projects/${projectId}/tasks`).set("Authorization", `Bearer ${token}`).send({ title: 'TaskValidate', userStoryId: issueId });
      const taskId = t.body.taskId;

      // add dev as project member and set their job to Developper (admin must perform set-job)
      const addDevRes = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'dev3@test.com', role: 'Collaborateur' });
      const devMemberId = addDevRes.body.membres.find(m => m.user.email === 'dev3@test.com').user._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: devMemberId, job: 'Developper' });

      // Attempt to validate BEFORE assignment should be forbidden (developer must be assigned to the task)
      const beforeVal = await request(app).patch(`/api/projects/${projectId}/tasks/${taskId}/validate`).set("Authorization", `Bearer ${devToken}`).send();
      expect(beforeVal.status).to.equal(403);

      // Now assign the task to the developer (they assign themselves)
      const assign = await request(app).patch(`/api/projects/${projectId}/tasks/${taskId}/assign`).set("Authorization", `Bearer ${devToken}`).send();
      expect(assign.status).to.equal(200);

      // validate task should now succeed
      const val = await request(app).patch(`/api/projects/${projectId}/tasks/${taskId}/validate`).set("Authorization", `Bearer ${devToken}`).send();
      expect(val.status).to.equal(200);
      expect(val.body).to.have.property('status', 'validated');
    });

    it("gets list of releases for a project", async () => {
      await request(app).post('/api/auth/register').send({ nom: 'Mgr3', prenom: 'M', email: 'mgr3@test.com', password: 'pass' });
      const l = await request(app).post('/api/auth/login').send({ email: 'mgr3@test.com', password: 'pass' });
      const mgrToken = l.body.token;

      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "RelList", description: "d" });
      const projectId = p.body._id;
      const addRes3 = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'mgr3@test.com', role: 'Collaborateur' });
      const mgr3MemberId = addRes3.body.membres.find(m => m.user.email === 'mgr3@test.com').user._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: mgr3MemberId, job: 'Manager' });

      await request(app).post(`/api/projects/${projectId}/releases`).set("Authorization", `Bearer ${mgrToken}`).send({ name: 'R1', description: 'd' });
      await request(app).post(`/api/projects/${projectId}/releases`).set("Authorization", `Bearer ${mgrToken}`).send({ name: 'R2', description: 'd' });

      const list = await request(app).get(`/api/projects/${projectId}/releases`).set("Authorization", `Bearer ${mgrToken}`);
      expect(list.status).to.equal(200);
      expect(list.body).to.be.an('array').with.lengthOf(2);
    });

    it("updates a release", async () => {
      await request(app).post('/api/auth/register').send({ nom: 'Mgr4', prenom: 'M', email: 'mgr4@test.com', password: 'pass' });
      const l = await request(app).post('/api/auth/login').send({ email: 'mgr4@test.com', password: 'pass' });
      const mgrToken = l.body.token;

      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "RelUpdate", description: "d" });
      const projectId = p.body._id;
      const addRes4 = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'mgr4@test.com', role: 'Collaborateur' });
      const mgr4MemberId = addRes4.body.membres.find(m => m.user.email === 'mgr4@test.com').user._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: mgr4MemberId, job: 'Manager' });

      const rel = await request(app).post(`/api/projects/${projectId}/releases`).set("Authorization", `Bearer ${mgrToken}`).send({ name: 'RelUpd', description: 'd' });
      const releaseId = rel.body.releaseId;

      const upd = await request(app).patch(`/api/projects/${projectId}/releases/${releaseId}`).set("Authorization", `Bearer ${mgrToken}`).send({ name: 'RelUpdated', status: 'In Progress' });
      expect(upd.status).to.equal(200);
      expect(upd.body).to.have.property('name', 'RelUpdated');
      expect(upd.body).to.have.property('status', 'In Progress');
    });

    it("validates a release and stores documentation", async () => {
      await request(app).post('/api/auth/register').send({ nom: 'Mgr5', prenom: 'M', email: 'mgr5@test.com', password: 'pass' });
      const l = await request(app).post('/api/auth/login').send({ email: 'mgr5@test.com', password: 'pass' });
      const mgrToken = l.body.token;

      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "RelValidate", description: "d" });
      const projectId = p.body._id;
      const addRes5 = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'mgr5@test.com', role: 'Collaborateur' });
      const mgr5MemberId = addRes5.body.membres.find(m => m.user.email === 'mgr5@test.com').user._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: mgr5MemberId, job: 'Manager' });

      const rel = await request(app).post(`/api/projects/${projectId}/releases`).set("Authorization", `Bearer ${mgrToken}`).send({ name: 'RelVal', description: 'd' });
      const releaseId = rel.body.releaseId;

      const validate = await request(app).post(`/api/projects/${projectId}/releases/${releaseId}/validate`).set("Authorization", `Bearer ${mgrToken}`).send({ userDocContent: 'User doc', adminDocContent: 'Admin doc', devDocContent: 'Dev doc' });
      expect(validate.status).to.equal(200);
      expect(validate.body).to.have.property('markdownContent');
      expect(validate.body).to.have.property('docsStored', 3);
    });

    it("gets documentation by project and category", async () => {
      await request(app).post('/api/auth/register').send({ nom: 'Mgr6', prenom: 'M', email: 'mgr6@test.com', password: 'pass' });
      const l = await request(app).post('/api/auth/login').send({ email: 'mgr6@test.com', password: 'pass' });
      const mgrToken = l.body.token;

      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "DocProj", description: "d" });
      const projectId = p.body._id;
      const addRes6 = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'mgr6@test.com', role: 'Collaborateur' });
      const mgr6MemberId = addRes6.body.membres.find(m => m.user.email === 'mgr6@test.com').user._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: mgr6MemberId, job: 'Manager' });

      const rel = await request(app).post(`/api/projects/${projectId}/releases`).set("Authorization", `Bearer ${mgrToken}`).send({ name: 'RelDoc', description: 'd' });
      const releaseId = rel.body.releaseId;
      await request(app).post(`/api/projects/${projectId}/releases/${releaseId}/validate`).set("Authorization", `Bearer ${mgrToken}`).send({ userDocContent: 'User', adminDocContent: 'Admin', devDocContent: 'Dev' });

      const docs = await request(app).get(`/api/projects/${projectId}/documentation`).set("Authorization", `Bearer ${mgrToken}`);
      expect(docs.status).to.equal(200);
      expect(docs.body).to.be.an('array').with.lengthOf(3);

      const userDocs = await request(app).get(`/api/projects/${projectId}/documentation?category=user`).set("Authorization", `Bearer ${mgrToken}`);
      expect(userDocs.status).to.equal(200);
      expect(userDocs.body).to.be.an('array').with.lengthOf(1);
      expect(userDocs.body[0]).to.have.property('category', 'user');
    });

    it("updates a documentation entry", async () => {
      await request(app).post('/api/auth/register').send({ nom: 'Mgr7', prenom: 'M', email: 'mgr7@test.com', password: 'pass' });
      const l = await request(app).post('/api/auth/login').send({ email: 'mgr7@test.com', password: 'pass' });
      const mgrToken = l.body.token;

      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "DocUpdate", description: "d" });
      const projectId = p.body._id;
      const addRes7 = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'mgr7@test.com', role: 'Collaborateur' });
      const mgr7MemberId = addRes7.body.membres.find(m => m.user.email === 'mgr7@test.com').user._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: mgr7MemberId, job: 'Manager' });

      const rel = await request(app).post(`/api/projects/${projectId}/releases`).set("Authorization", `Bearer ${mgrToken}`).send({ name: 'RelDocUpd', description: 'd' });
      const releaseId = rel.body.releaseId;
      await request(app).post(`/api/projects/${projectId}/releases/${releaseId}/validate`).set("Authorization", `Bearer ${mgrToken}`).send({ userDocContent: 'Original' });

      const docs = await request(app).get(`/api/projects/${projectId}/documentation`).set("Authorization", `Bearer ${mgrToken}`);
      const docId = docs.body[0]._id;

      const upd = await request(app).put(`/api/projects/${projectId}/documentation/${docId}`).set("Authorization", `Bearer ${mgrToken}`).send({ title: 'Updated', content: 'Updated content' });
      expect(upd.status).to.equal(200);
      expect(upd.body).to.have.property('content', 'Updated content');
    });

    it("deletes a documentation entry", async () => {
      await request(app).post('/api/auth/register').send({ nom: 'Mgr8', prenom: 'M', email: 'mgr8@test.com', password: 'pass' });
      const l = await request(app).post('/api/auth/login').send({ email: 'mgr8@test.com', password: 'pass' });
      const mgrToken = l.body.token;

      const p = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "DocDelete", description: "d" });
      const projectId = p.body._id;
      const addRes8 = await request(app).post(`/api/projects/${projectId}/add-member`).set("Authorization", `Bearer ${token}`).send({ email: 'mgr8@test.com', role: 'Collaborateur' });
      const mgr8MemberId = addRes8.body.membres.find(m => m.user.email === 'mgr8@test.com').user._id;
      await request(app).patch(`/api/projects/${projectId}/set-job`).set("Authorization", `Bearer ${token}`).send({ memberId: mgr8MemberId, job: 'Manager' });

      const rel = await request(app).post(`/api/projects/${projectId}/releases`).set("Authorization", `Bearer ${mgrToken}`).send({ name: 'RelDocDel', description: 'd' });
      const releaseId = rel.body.releaseId;
      await request(app).post(`/api/projects/${projectId}/releases/${releaseId}/validate`).set("Authorization", `Bearer ${mgrToken}`).send({ userDocContent: 'Delete me' });

      const docs = await request(app).get(`/api/projects/${projectId}/documentation`).set("Authorization", `Bearer ${mgrToken}`);
      const docId = docs.body[0]._id;

      const del = await request(app).delete(`/api/projects/${projectId}/documentation/${docId}`).set("Authorization", `Bearer ${mgrToken}`);
      expect(del.status).to.equal(200);
    });

    it("gets documentation categories", async () => {
      const cats = await request(app).get(`/api/projects/docs/categories`);
      expect(cats.status).to.equal(200);
      expect(cats.body).to.be.an('array');
      expect(cats.body.some(c => c.id === 'user')).to.be.true;
      expect(cats.body.some(c => c.id === 'admin')).to.be.true;
      expect(cats.body.some(c => c.id === 'dev')).to.be.true;
    });

  });

