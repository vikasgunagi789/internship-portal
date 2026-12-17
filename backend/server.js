const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = 5000;

const ROOT = __dirname;
const PHOTO_DIR = path.join(ROOT, "uploads", "photos");
const RESUME_DIR = path.join(ROOT, "uploads", "resumes");
const DATA_DIR = path.join(ROOT, "data");
const APPLICATIONS_FILE = path.join(DATA_DIR, "applications.json");

// Create storage folders automatically.
[PHOTO_DIR, RESUME_DIR, DATA_DIR].forEach((folder) => {
  fs.mkdirSync(folder, { recursive: true });
});

if (!fs.existsSync(APPLICATIONS_FILE)) {
  fs.writeFileSync(APPLICATIONS_FILE, "[]");
}

app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://10.108.180.138:5173"
  ]
}));
app.use(express.json());

const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PHOTO_DIR),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomUUID()}.jpg`);
  }
});

const resumeStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, RESUME_DIR),
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomUUID()}${extension}`);
  }
});

const uploadPhoto = multer({
  storage: photoStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    cb(null, file.mimetype === "image/jpeg");
  }
});

const uploadResume = multer({
  storage: resumeStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];
    cb(null, allowed.includes(file.mimetype));
  }
});

function readApplications() {
  return JSON.parse(fs.readFileSync(APPLICATIONS_FILE, "utf8"));
}

function saveApplications(applications) {
  fs.writeFileSync(
    APPLICATIONS_FILE,
    JSON.stringify(applications, null, 2)
  );
}

// Demo internship data.
const internships = [
  {
    id: 1,
    title: "Frontend Developer Intern",
    company: "TechNova Solutions",
    location: "Bengaluru / Remote",
    type: "Remote",
    duration: "3 Months",
    stipend: "₹8,000 - ₹12,000/month",
    category: "Development",
    description: "Build responsive web interfaces using React and modern CSS.",
    skills: ["HTML", "CSS", "JavaScript", "React"]
  },
  {
    id: 2,
    title: "UI/UX Design Intern",
    company: "PixelCraft Studio",
    location: "Bengaluru",
    type: "Hybrid",
    duration: "2 Months",
    stipend: "₹6,000 - ₹10,000/month",
    category: "Design",
    description: "Help design intuitive digital products and prototypes.",
    skills: ["Figma", "Wireframing", "Prototyping"]
  },
  {
    id: 3,
    title: "Data Analyst Intern",
    company: "DataBridge Analytics",
    location: "Remote",
    type: "Remote",
    duration: "3 Months",
    stipend: "₹10,000/month",
    category: "Data",
    description: "Work with datasets, dashboards, and business insights.",
    skills: ["Excel", "SQL", "Python"]
  },
  {
    id: 4,
    title: "Digital Marketing Intern",
    company: "GrowthSphere",
    location: "Mysuru",
    type: "On-site",
    duration: "2 Months",
    stipend: "₹5,000 - ₹8,000/month",
    category: "Marketing",
    description: "Assist with content planning, campaigns, and analytics.",
    skills: ["SEO", "Content", "Social Media"]
  }
];

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Internship portal backend is running." });
});

app.get("/api/internships", (req, res) => {
  res.json(internships);
});

// Store the photograph captured during the disclosed camera session.
app.post("/api/photos", uploadPhoto.single("photo"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: "A valid JPEG photograph is required."
    });
  }

  res.status(201).json({
    message: "Photograph received.",
    photoId: req.file.filename
  });
});

// Save the application and associate its previously uploaded photo.
app.post(
  "/api/applications",
  uploadResume.single("resume"),
  (req, res) => {
    try {
      const {
        fullName,
        email,
        phone,
        internshipId,
        coverLetter,
        photoId,
        photoConsent
      } = req.body;

      if (!fullName || !email || !phone || !internshipId || !photoId) {
        return res.status(400).json({
          message: "Please complete all required fields."
        });
      }

      if (photoConsent !== "true") {
        return res.status(400).json({
          message: "Photo consent is required to submit this application."
        });
      }

      const internship = internships.find(
        (item) => item.id === Number(internshipId)
      );

      if (!internship) {
        return res.status(400).json({
          message: "Invalid internship selected."
        });
      }

      // Only accept a photo filename created by this server.
      const safePhotoId = path.basename(photoId);
      const photoPath = path.join(PHOTO_DIR, safePhotoId);

      if (
        safePhotoId !== photoId ||
        !fs.existsSync(photoPath) ||
        !safePhotoId.endsWith(".jpg")
      ) {
        return res.status(400).json({
          message: "The photo could not be verified. Please try again."
        });
      }

      const applications = readApplications();

      const application = {
        id: crypto.randomUUID(),
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        internshipId: internship.id,
        internshipTitle: internship.title,
        coverLetter: (coverLetter || "").trim(),
        photoId: safePhotoId,
        resume: req.file ? req.file.filename : null,
        submittedAt: new Date().toISOString(),
        status: "Received"
      };

      applications.push(application);
      saveApplications(applications);

      res.status(201).json({
        message: "Your application has been received successfully!",
        applicationId: application.id
      });
    } catch (error) {
      console.error("Application error:", error);
      res.status(500).json({
        message: "Unable to save your application."
      });
    }
  }
);

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});