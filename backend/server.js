require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { initDB } = require('./db');

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET;

let db;

// Initialize DB
(async () => {
  db = await initDB();
})();

// Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Middleware
app.use(cors());
app.use(express.json());

// Auth middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader?.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
}

// Multer setup (memory storage)
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Routes

// Login
app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const user = await db.get('SELECT * FROM users WHERE email = ?', email);
  if (!user) return res.status(400).json({ message: 'Invalid email or password' });

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) return res.status(400).json({ message: 'Invalid email or password' });

  const token = jwt.sign({ email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, role: user.role });
});

// Upload scan (Technician only)
app.post('/upload-scan', authenticateToken, upload.single('image'), async (req, res) => {
  if (req.user.role !== 'Technician') return res.status(403).json({ message: 'Forbidden' });

  const { patient_name, patient_id, scan_type, region } = req.body;

  if (!req.file || !patient_name || !patient_id || !scan_type || !region) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const streamUpload = (buffer) =>
      new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream({ resource_type: 'image' }, (error, result) => {
          if (result) resolve(result);
          else reject(error);
        }).end(buffer);
      });

    const result = await streamUpload(req.file.buffer);

    const upload_date = new Date().toISOString();

    await db.run(
      `INSERT INTO scans (patient_name, patient_id, scan_type, region, image_url, upload_date) VALUES (?, ?, ?, ?, ?, ?)`,
      [patient_name, patient_id, scan_type, region, result.secure_url, upload_date]
    );

    res.json({ message: 'Upload successful', imageUrl: result.secure_url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Upload failed' });
  }
});

// Get scans (Dentist only)
app.get('/scans', authenticateToken, async (req, res) => {
  if (req.user.role !== 'Dentist') return res.status(403).json({ message: 'Forbidden' });

  const scans = await db.all('SELECT * FROM scans ORDER BY upload_date DESC');
  res.json(scans);
});

// Ping test
app.get('/ping', (req, res) => {
  res.send('pong');
});

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});


const PDFDocument = require('pdfkit');
const axios = require('axios');

// Generate PDF for a scan
app.get('/scan/:id/report', authenticateToken, async (req, res) => {
  if (req.user.role !== 'Dentist') return res.status(403).json({ message: 'Forbidden' });

  const scan = await db.get('SELECT * FROM scans WHERE id = ?', req.params.id);
  if (!scan) return res.status(404).json({ message: 'Scan not found' });

  try {
    const doc = new PDFDocument();
    const filename = `Scan_Report_${scan.patient_id}.pdf`;

    // Set headers
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/pdf');

    // Pipe PDF to response
    doc.pipe(res);

    // Title
    doc.fontSize(18).text('Scan Report', { align: 'center' });
    doc.moveDown();

    // Patient Info
    doc.fontSize(12).text(`Patient Name: ${scan.patient_name}`);
    doc.text(`Patient ID: ${scan.patient_id}`);
    doc.text(`Scan Type: ${scan.scan_type}`);
    doc.text(`Region: ${scan.region}`);
    doc.text(`Upload Date: ${new Date(scan.upload_date).toLocaleString()}`);
    doc.moveDown();

    // Fetch and embed image from Cloudinary
    const imageResponse = await axios.get(scan.image_url, { responseType: 'arraybuffer' });
    const imageBuffer = Buffer.from(imageResponse.data, 'base64');

    doc.text('Scan Image:', { underline: true });
    doc.image(imageBuffer, {
      fit: [400, 300],
      align: 'center',
      valign: 'center'
    });

    doc.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to generate report' });
  }
});

