const { MongoClient, ObjectId } = require("mongodb");

const mongoUri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME || "student_placement_portal";

let clientPromise;
let indexesReady = false;

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
    },
    body: JSON.stringify(body)
  };
}

function serialize(doc) {
  return { ...doc, _id: doc._id.toString() };
}

function parseBody(event) {
  if (!event.body) return {};
  try {
    return JSON.parse(event.body);
  } catch (_error) {
    return {};
  }
}

async function getDb() {
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not configured in Netlify environment variables.");
  }

  if (!clientPromise) {
    clientPromise = new MongoClient(mongoUri).connect();
  }

  const client = await clientPromise;
  const db = client.db(dbName);

  if (!indexesReady) {
    await Promise.all([
      db.collection("students").createIndex({ name: 1 }),
      db.collection("jobs").createIndex({ postedAt: -1 }),
      db.collection("applications").createIndex({ studentId: 1, jobId: 1 })
    ]);
    indexesReady = true;
  }

  return db;
}

async function handleStudents(event, db) {
  if (event.httpMethod === "GET") {
    const students = await db.collection("students").find({}).sort({ cgpa: -1, name: 1 }).limit(24).toArray();
    return json(200, students.map(serialize));
  }

  if (event.httpMethod === "POST") {
    const body = parseBody(event);
    const student = {
      name: body.name?.trim(),
      branch: body.branch?.trim(),
      year: Number(body.year),
      cgpa: Number(body.cgpa),
      skills: Array.isArray(body.skills)
        ? body.skills
        : String(body.skills || "")
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean),
      portfolioUrl: body.portfolioUrl?.trim(),
      status: body.status || "Open to opportunities",
      createdAt: new Date()
    };

    if (!student.name || !student.branch || !student.year || Number.isNaN(student.cgpa)) {
      return json(400, { error: "Name, branch, year, and CGPA are required." });
    }

    const result = await db.collection("students").insertOne(student);
    return json(201, { ...student, _id: result.insertedId.toString() });
  }

  return json(405, { error: "Method not allowed." });
}

async function handleJobs(event, db) {
  if (event.httpMethod === "GET") {
    const jobs = await db.collection("jobs").find({}).sort({ postedAt: -1 }).limit(20).toArray();
    return json(200, jobs.map(serialize));
  }

  if (event.httpMethod === "POST") {
    const body = parseBody(event);
    const job = {
      company: body.company?.trim(),
      role: body.role?.trim(),
      location: body.location?.trim(),
      package: body.package?.trim(),
      eligibility: body.eligibility?.trim(),
      type: body.type || "Full-time",
      postedAt: new Date()
    };

    if (!job.company || !job.role || !job.location || !job.package) {
      return json(400, { error: "Company, role, location, and package are required." });
    }

    const result = await db.collection("jobs").insertOne(job);
    return json(201, { ...job, _id: result.insertedId.toString() });
  }

  return json(405, { error: "Method not allowed." });
}

async function handleApplications(event, db) {
  if (event.httpMethod !== "POST") {
    return json(405, { error: "Method not allowed." });
  }

  try {
    const body = parseBody(event);
    const application = {
      studentId: new ObjectId(body.studentId),
      jobId: new ObjectId(body.jobId),
      coverNote: body.coverNote?.trim() || "",
      status: "Submitted",
      appliedAt: new Date()
    };
    const result = await db.collection("applications").insertOne(application);
    return json(201, { ...application, _id: result.insertedId.toString() });
  } catch (_error) {
    return json(400, { error: "Valid studentId and jobId are required." });
  }
}

async function handleDashboard(db) {
  const students = db.collection("students");
  const jobs = db.collection("jobs");
  const applications = db.collection("applications");
  const [placedCount, totalStudents, totalJobs, totalApplications] = await Promise.all([
    students.countDocuments({ status: /placed/i }),
    students.countDocuments(),
    jobs.countDocuments(),
    applications.countDocuments()
  ]);

  return json(200, {
    totalStudents,
    totalJobs,
    totalApplications,
    placedCount,
    placementRate: totalStudents ? Math.round((placedCount / totalStudents) * 100) : 0
  });
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return json(204, {});
  }

  const route = `/${(event.path.split("/.netlify/functions/api")[1] || event.path.split("/api")[1] || "").replace(/^\/+/, "")}`;

  try {
    if (route === "/health") {
      const db = await getDb();
      await db.command({ ping: 1 });
      return json(200, {
        status: "ok",
        database: "connected",
        timestamp: new Date().toISOString()
      });
    }

    const db = await getDb();

    if (route === "/students") return handleStudents(event, db);
    if (route === "/jobs") return handleJobs(event, db);
    if (route === "/applications") return handleApplications(event, db);
    if (route === "/dashboard") return handleDashboard(db);

    return json(404, { error: "API route not found." });
  } catch (error) {
    return json(500, { error: error.message });
  }
};
