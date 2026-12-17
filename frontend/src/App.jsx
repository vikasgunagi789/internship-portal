
import React, { useEffect, useRef, useState } from "react";

const API = "http://localhost:5000/api";

const demoInternships = [
  {
    id: 1,
    title: "Frontend Developer Intern",
    company: "TechNova Solutions",
    location: "Bengaluru / Remote",
    stipend: "₹10,000 – ₹15,000 / month",
    duration: "3 months",
    type: "Remote",
    category: "Engineering",
    skills: ["HTML", "CSS", "JavaScript", "React"],
    logo: "T",
    color: "#4285F4",
    description:
      "Work with the product team to build responsive web interfaces, improve user experiences, and develop modern frontend features.",
  },
  {
    id: 2,
    title: "UI/UX Design Intern",
    company: "PixelCraft Studio",
    location: "Bengaluru",
    stipend: "₹8,000 – ₹12,000 / month",
    duration: "2 months",
    type: "Hybrid",
    category: "Design",
    skills: ["Figma", "Wireframing", "Prototyping"],
    logo: "P",
    color: "#EA4335",
    description:
      "Assist designers in creating intuitive user experiences, wireframes, prototypes, and polished interface designs.",
  },
  {
    id: 3,
    title: "Data Analyst Intern",
    company: "DataBridge Analytics",
    location: "Remote",
    stipend: "₹10,000 / month",
    duration: "3 months",
    type: "Remote",
    category: "Data",
    skills: ["Excel", "SQL", "Python"],
    logo: "D",
    color: "#34A853",
    description:
      "Explore datasets, prepare reports, and help the analytics team turn business data into useful insights.",
  },
  {
    id: 4,
    title: "Digital Marketing Intern",
    company: "GrowthSphere",
    location: "Mysuru",
    stipend: "₹6,000 – ₹9,000 / month",
    duration: "2 months",
    type: "On-site",
    category: "Marketing",
    skills: ["SEO", "Content", "Social Media"],
    logo: "G",
    color: "#FBBC04",
    description:
      "Support digital campaigns, create content, research audiences, and help improve online engagement.",
  },
];

function CompanyLogo({ internship, large = false }) {
  return (
    <div
      className={`company-logo ${large ? "company-logo-large" : ""}`}
      style={{ "--logo-color": internship.color || "#4285F4" }}
    >
      {internship.logo || internship.company?.charAt(0) || "C"}
    </div>
  );
}

export default function App() {
  const [internships, setInternships] = useState(demoInternships);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All locations");
  const [category, setCategory] = useState("All categories");
  const [selected, setSelected] = useState(null);

  const [stage, setStage] = useState("list");
  const [consent, setConsent] = useState(false);
  const [stream, setStream] = useState(null);
  const [photoId, setPhotoId] = useState("");
  const [cameraError, setCameraError] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successId, setSuccessId] = useState("");

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    coverLetter: "",
    resume: null,
  });

  useEffect(() => {
    fetch(`${API}/internships`)
      .then((res) => {
        if (!res.ok) throw new Error("Could not load internships");
        return res.json();
      })
      .then((data) => {
        const list = Array.isArray(data) ? data : data.internships;
        if (Array.isArray(list) && list.length) {
          setInternships(
            list.map((job, index) => ({
              ...demoInternships[index % demoInternships.length],
              ...job,
              id: job.id || job._id || index + 1,
            }))
          );
        }
      })
      .catch(() => {
        // Keep the demo listings visible if the backend is offline.
      });
  }, []);

  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }
  }, [stream, stage]);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
  }

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const filteredInternships = internships.filter((job) => {
    const text = `${job.title} ${job.company} ${(job.skills || []).join(" ")}`.toLowerCase();
    const matchesSearch = text.includes(search.toLowerCase());
    const matchesLocation =
      location === "All locations" ||
      (job.location || "").toLowerCase().includes(location.toLowerCase());
    const matchesCategory =
      category === "All categories" || job.category === category;

    return matchesSearch && matchesLocation && matchesCategory;
  });

  function openApplication(job) {
    setSelected(job);
    setStage("consent");
    setConsent(false);
    setPhotoId("");
    setCameraError("");
    setSuccessId("");
    setForm({
      name: "",
      email: "",
      phone: "",
      coverLetter: "",
      resume: null,
    });
  }

  async function startCamera() {
    if (!consent) {
      setCameraError("Please read and accept the photo consent first.");
      return;
    }

    setCameraError("");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access requires HTTPS or localhost.");
      }

      const cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });

      streamRef.current = cameraStream;
      setStream(cameraStream);
      setStage("camera");

      // Capture one photo after the camera preview becomes available.
      setTimeout(async () => {
        const video = videoRef.current;
        if (!video || !video.videoWidth || !streamRef.current) return;

        try {
          setUploadingPhoto(true);

          const canvas = document.createElement("canvas");
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;

          const context = canvas.getContext("2d");
          context.drawImage(video, 0, 0, canvas.width, canvas.height);

          const blob = await new Promise((resolve) =>
            canvas.toBlob(resolve, "image/jpeg", 0.88)
          );

          if (!blob) throw new Error("Could not capture the photo.");

          const photoFile = new File([blob], "application-photo.jpg", {
            type: "image/jpeg",
          });

          const photoData = new FormData();
          photoData.append("photo", photoFile);

          const response = await fetch(`${API}/photos`, {
            method: "POST",
            body: photoData,
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.message || "Photo upload failed.");
          }

          setPhotoId(result.photoId || result.id || result.filename || "");
          stopCamera();
          setStage("form");
        } catch (error) {
          setCameraError(error.message || "Photo capture failed.");
          stopCamera();
          setStage("consent");
        } finally {
          setUploadingPhoto(false);
        }
      }, 1800);
    } catch (error) {
      setCameraError(
        error.message ||
          "Camera access was not available. Please allow camera access and try again."
      );
      stopCamera();
      setStage("consent");
    }
  }

  function updateForm(event) {
    const { name, value, files } = event.target;
    setForm((current) => ({
      ...current,
      [name]: files ? files[0] : value,
    }));
  }

  async function submitApplication(event) {
    event.preventDefault();

    if (!photoId) {
      setCameraError("The application photo is missing. Please try again.");
      return;
    }

    if (!form.resume) {
      setCameraError("Please attach your resume.");
      return;
    }

    setSubmitting(true);
    setCameraError("");

    try {
      const data = new FormData();
      data.append("name", form.name);
      data.append("email", form.email);
      data.append("phone", form.phone);
      data.append("coverLetter", form.coverLetter);
      data.append("internship", selected.title);
      data.append("company", selected.company);
      data.append("photoId", photoId);
      data.append("photoConsent", "true");
      data.append("resume", form.resume);

      const response = await fetch(`${API}/applications`, {
        method: "POST",
        body: data,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Application could not be submitted.");
      }

      setSuccessId(result.applicationId || result.id || "Submitted");
      setStage("success");
    } catch (error) {
      setCameraError(error.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function closeApplication() {
    stopCamera();
    setStage("list");
    setSelected(null);
    setCameraError("");
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={() => setStage("list")}>
          <span className="brand-mark">
            <span>N</span>
          </span>
          <span className="brand-name">NextStep</span>
          <span className="brand-subtitle">Careers</span>
        </a>

        <nav className="desktop-nav">
          <a href="#internships">Internships</a>
          <a href="#how-it-works">How it works</a>
          <a href="#about">About</a>
        </nav>

        <a className="header-signin" href="#internships">
          Explore jobs
        </a>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              YOUR NEXT CHAPTER STARTS HERE
            </div>

            <h1>
              Find work that
              <br />
              <span className="google-word">
                moves you<span className="blue-dot">.</span>
              </span>
            </h1>

            <p className="hero-description">
              Discover internships, build real-world skills, and take the
              next step toward a career you love.
            </p>

            <div className="hero-search">
              <span className="search-symbol">⌕</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Try “Frontend Developer” or “Design”"
                aria-label="Search internships"
              />
              <button
                onClick={() =>
                  document
                    .getElementById("internships")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Search
              </button>
            </div>

            <div className="hero-note">
              <span>✓</span> Explore opportunities from anywhere
              <span className="note-divider">·</span>
              Made for your next step
            </div>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="art-card art-card-main">
              <div className="art-card-top">
                <div className="art-mini-logo">N</div>
                <span className="art-status">Opportunity</span>
              </div>
              <div className="art-line art-line-long" />
              <div className="art-line art-line-short" />
              <div className="art-tags">
                <span>Learn</span>
                <span>Build</span>
                <span>Grow</span>
              </div>
              <div className="art-bottom">
                <div className="art-avatar">✦</div>
                <div>
                  <div className="art-line art-line-mid" />
                  <div className="art-line art-line-tiny" />
                </div>
              </div>
            </div>
            <div className="floating-dot dot-blue" />
            <div className="floating-dot dot-red" />
            <div className="floating-dot dot-yellow" />
            <div className="floating-dot dot-green" />
            <div className="art-caption">Your future is full of possibilities.</div>
          </div>
        </section>

        <section className="trust-strip">
          <div>
            <strong>Discover</strong>
            <span>Find roles that match your interests</span>
          </div>
          <div>
            <strong>Develop</strong>
            <span>Learn by working on real projects</span>
          </div>
          <div>
            <strong>Grow</strong>
            <span>Build experience for your future</span>
          </div>
        </section>

        <section className="internship-section" id="internships">
          <div className="section-heading">
            <div>
              <div className="section-kicker">EXPLORE OPPORTUNITIES</div>
              <h2>Internships worth exploring.</h2>
              <p>Find a place to learn, contribute, and make an impact.</p>
            </div>
            <span className="result-count">
              {filteredInternships.length} opportunities
            </span>
          </div>

          <div className="filter-row">
            <label className="filter-search">
              <span>⌕</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search roles, skills, companies"
              />
            </label>

            <select value={location} onChange={(e) => setLocation(e.target.value)}>
              <option>All locations</option>
              <option>Bengaluru</option>
              <option>Mysuru</option>
              <option>Remote</option>
            </select>

            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>All categories</option>
              <option>Engineering</option>
              <option>Design</option>
              <option>Data</option>
              <option>Marketing</option>
            </select>
          </div>

          <div className="job-grid">
            {filteredInternships.map((job) => (
              <article className="job-card" key={job.id}>
                <div className="job-card-top">
                  <CompanyLogo internship={job} />
                  <span className="job-type">{job.type || "Internship"}</span>
                </div>

                <div className="job-company">{job.company}</div>
                <h3>{job.title}</h3>

                <div className="job-meta">
                  <span>⌖ {job.location}</span>
                  <span>◷ {job.duration || "3 months"}</span>
                </div>

                <div className="job-stipend">
                  {job.stipend || "Stipend details available"}
                </div>

                <div className="skill-list">
                  {(job.skills || []).slice(0, 4).map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </div>

                <div className="job-card-footer">
                  <button className="text-button" onClick={() => setSelected(job)}>
                    View details
                  </button>
                  <button className="apply-button" onClick={() => openApplication(job)}>
                    Apply now <span>→</span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {filteredInternships.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">⌕</div>
              <h3>No matching internships</h3>
              <p>Try changing your search or filters.</p>
              <button
                className="text-button"
                onClick={() => {
                  setSearch("");
                  setLocation("All locations");
                  setCategory("All categories");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>

        <section className="how-section" id="how-it-works">
          <div className="section-kicker">A SIMPLE JOURNEY</div>
          <h2>Your next step, made simple.</h2>
          <div className="steps-grid">
            <div className="step-card">
              <span className="step-number blue">01</span>
              <h3>Explore</h3>
              <p>Discover opportunities that match your interests and skills.</p>
            </div>
            <div className="step-card">
              <span className="step-number red">02</span>
              <h3>Apply</h3>
              <p>Share your details and submit your application securely.</p>
            </div>
            <div className="step-card">
              <span className="step-number green">03</span>
              <h3>Move forward</h3>
              <p>Take the next step toward practical experience and growth.</p>
            </div>
          </div>
        </section>

        <section className="bottom-cta" id="about">
          <div>
            <div className="section-kicker">START SOMETHING GREAT</div>
            <h2>Your next opportunity is out there.</h2>
            <p>Take a look at the internships and find your starting point.</p>
          </div>
          <button
            className="cta-button"
            onClick={() =>
              document.getElementById("internships")?.scrollIntoView({ behavior: "smooth" })
            }
          >
            Explore internships <span>→</span>
          </button>
        </section>
      </main>

      <footer className="footer">
        <a className="brand" href="#">
          <span className="brand-mark"><span>N</span></span>
          <span className="brand-name">NextStep</span>
          <span className="brand-subtitle">Careers</span>
        </a>
        <span>Explore. Learn. Grow.</span>
        <span>© 2026 NextStep Careers</span>
      </footer>

      {selected && stage === "list" && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal detail-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelected(null)}>×</button>
            <div className="detail-company">
              <CompanyLogo internship={selected} large />
              <div>
                <div className="job-company">{selected.company}</div>
                <h2>{selected.title}</h2>
              </div>
            </div>
            <div className="detail-meta">
              <span>⌖ {selected.location}</span>
              <span>◷ {selected.duration || "3 months"}</span>
              <span>{selected.stipend}</span>
            </div>
            <h3>About this opportunity</h3>
            <p>{selected.description}</p>
            <h3>Skills you may use</h3>
            <div className="skill-list">
              {(selected.skills || []).map((skill) => <span key={skill}>{skill}</span>)}
            </div>
            <button className="primary-wide" onClick={() => openApplication(selected)}>
              Apply for this internship →
            </button>
          </div>
        </div>
      )}

      {stage !== "list" && (
        <div className="modal-backdrop" onClick={closeApplication}>
          <div className="modal application-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeApplication}>×</button>

            {stage === "consent" && (
              <>
                <div className="modal-step">APPLICATION · STEP 1 OF 2</div>
                <h2>Before you apply</h2>
                <p className="modal-intro">
                  You're applying for <strong>{selected?.title}</strong> at{" "}
                  <strong>{selected?.company}</strong>.
                </p>
                <div className="consent-panel">
                  <h3>Application agreement</h3>
                  <p>
                    This application asks to upload your resume using your camera.
                    The resume will be uploaded with your application record. It is
                    not an identity verification or background check.
                  </p>
                  <p>
                    Your browser will show its own camera permission prompt. You can
                    decline and close this application at any time.
                  </p>
                  <label className="consent-check">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    <span>
                      I understand and agree and
                      upload for this application.
                    </span>
                  </label>
                </div>
                {cameraError && <div className="error-message">{cameraError}</div>}
                <button className="primary-wide" disabled={!consent} onClick={startCamera}>
                  Continue and allow access →
                </button>
                <button className="secondary-wide" onClick={closeApplication}>
                  Cancel application
                </button>
              </>
            )}

            {stage === "camera" && (
              <>
                <div className="modal-step">APPLICATION · PHOTO</div>
                <h2>Camera preview</h2>
                <p className="modal-intro">
                  Keep your face visible. One photo will be captured and uploaded
                  automatically. The camera will then turn off.
                </p>
                <div className="camera-preview">
                  <video ref={videoRef} autoPlay playsInline muted />
                </div>
                <div className="camera-status">
                  <span className="record-dot" />
                  {uploadingPhoto ? "Uploading your photo…" : "Camera is active"}
                </div>
                {cameraError && <div className="error-message">{cameraError}</div>}
                <button className="secondary-wide" onClick={() => {
                  stopCamera();
                  setStage("consent");
                }}>
                  Stop camera and cancel
                </button>
              </>
            )}

            {stage === "form" && (
              <>
                <div className="modal-step">APPLICATION · STEP 2 OF 2</div>
                <h2>Complete your application</h2>
                <p className="modal-intro">
                  Your one-time photo has been uploaded. The camera is now off.
                </p>
                <form className="application-form" onSubmit={submitApplication}>
                  <label>
                    Full name
                    <input name="name" value={form.name} onChange={updateForm} required />
                  </label>
                  <label>
                    Email address
                    <input name="email" type="email" value={form.email} onChange={updateForm} required />
                  </label>
                  <label>
                    Phone number
                    <input name="phone" type="tel" value={form.phone} onChange={updateForm} required />
                  </label>
                  <label>
                    Resume (PDF)
                    <input name="resume" type="file" accept=".pdf,.doc,.docx" onChange={updateForm} required />
                  </label>
                  <label>
                    Short introduction
                    <textarea
                      name="coverLetter"
                      rows="4"
                      value={form.coverLetter}
                      onChange={updateForm}
                      placeholder="Tell the company a little about yourself…"
                    />
                  </label>
                  {cameraError && <div className="error-message">{cameraError}</div>}
                  <button className="primary-wide" type="submit" disabled={submitting}>
                    {submitting ? "Submitting…" : "Submit application →"}
                  </button>
                </form>
              </>
            )}

            {stage === "success" && (
              <div className="success-view">
                <div className="success-icon">✓</div>
                <div className="modal-step">APPLICATION RECEIVED</div>
                <h2>You're one step closer.</h2>
                <p>
                  Your application for <strong>{selected?.title}</strong> has been
                  submitted successfully.
                </p>
                <div className="application-reference">
                  Reference: <strong>{successId}</strong>
                </div>
                <button className="primary-wide" onClick={closeApplication}>
                  Back to internships
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
