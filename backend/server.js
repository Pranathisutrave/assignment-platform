const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pdfParse = require('pdf-parse');
const natural = require('natural');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['application/pdf', 'text/plain'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only PDF and text files are allowed.'));
        }
    }
});

// In-memory database (replace with real database in production)
let users = [
    { id: '1', name: 'John Student', email: 'student@example.com', role: 'student' },
    { id: '2', name: 'Dr. Smith', email: 'instructor@example.com', role: 'instructor' }
];

let assignments = [];
let submissions = [];

// AI/ML Helper Functions
class AIEvaluator {
    // Calculate text similarity using TF-IDF and cosine similarity
    static calculateSimilarity(text1, text2) {
        const tfidf = new natural.TfIdf();
        tfidf.addDocument(text1);
        tfidf.addDocument(text2);
        
        // Simple similarity calculation (0-1 scale)
        let similarity = 0;
        const terms = new Set();
        
        tfidf.listTerms(0).forEach(item => terms.add(item.term));
        tfidf.listTerms(1).forEach(item => terms.add(item.term));
        
        let dotProduct = 0;
        let magnitude1 = 0;
        let magnitude2 = 0;
        
        terms.forEach(term => {
            const tfidf1 = tfidf.tfidf(term, 0);
            const tfidf2 = tfidf.tfidf(term, 1);
            
            dotProduct += tfidf1 * tfidf2;
            magnitude1 += tfidf1 * tfidf1;
            magnitude2 += tfidf2 * tfidf2;
        });
        
        if (magnitude1 === 0 || magnitude2 === 0) return 0;
        
        similarity = dotProduct / (Math.sqrt(magnitude1) * Math.sqrt(magnitude2));
        return similarity;
    }

    // Generate automated feedback
    static generateFeedback(text, maxScore = 100) {
        const feedback = [];
        let score = 70; // Base score
        
        // Analyze text length
        const wordCount = text.split(/\s+/).length;
        if (wordCount < 100) {
            feedback.push("Submission is too brief. Consider adding more details.");
            score -= 10;
        } else if (wordCount > 1000) {
            feedback.push("Good length. Comprehensive coverage of topic.");
            score += 5;
        }
        
        // Check for key sections
        const hasIntroduction = /introduction|overview|beginning/i.test(text);
        const hasConclusion = /conclusion|summary|finally|in conclusion/i.test(text);
        
        if (!hasIntroduction) {
            feedback.push("Missing clear introduction section.");
            score -= 5;
        }
        if (!hasConclusion) {
            feedback.push("Consider adding a conclusion to summarize key points.");
            score -= 5;
        }
        
        // Check for depth of explanation
        const depthIndicators = ['because', 'therefore', 'however', 'consequently', 'furthermore'];
        let depthScore = 0;
        depthIndicators.forEach(indicator => {
            if (text.toLowerCase().includes(indicator)) {
                depthScore += 2;
            }
        });
        
        if (depthScore < 5) {
            feedback.push("The explanation lacks depth. Try to elaborate on your points.");
            score -= 5;
        } else {
            feedback.push("Good use of explanatory language.");
            score += 5;
        }
        
        // Check for examples
        if (text.match(/example|for instance|such as/i)) {
            feedback.push("Good use of examples to illustrate points.");
            score += 5;
        } else {
            feedback.push("Consider adding examples to support your arguments.");
        }
        
        // Ensure score is within bounds
        score = Math.max(0, Math.min(maxScore, score));
        
        return {
            feedback_summary: feedback.join(" "),
            score: Math.round(score)
        };
    }

    // Check plagiarism risk
    static checkPlagiarismRisk(submissionText, existingSubmissions) {
        if (existingSubmissions.length === 0) {
            return { risk: "0%", matches: [] };
        }
        
        let maxSimilarity = 0;
        const matches = [];
        
        existingSubmissions.forEach(sub => {
            const similarity = this.calculateSimilarity(submissionText, sub.text);
            if (similarity > maxSimilarity) {
                maxSimilarity = similarity;
            }
            
            if (similarity > 0.3) { // Threshold for potential plagiarism
                matches.push({
                    submissionId: sub.id,
                    similarity: Math.round(similarity * 100)
                });
            }
        });
        
        // Convert similarity to risk percentage
        const riskPercentage = Math.round(maxSimilarity * 100);
        
        return {
            risk: `${riskPercentage}%`,
            matches: matches
        };
    }
}

// Routes

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Server is running' });
});

// Get all users
app.get('/api/users', (req, res) => {
    res.json(users);
});

// Create assignment (Instructor)
app.post('/api/assignments', (req, res) => {
    try {
        const { title, description, dueDate, instructorId } = req.body;
        
        if (!title || !description || !dueDate || !instructorId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        
        const newAssignment = {
            id: uuidv4(),
            title,
            description,
            dueDate,
            instructorId,
            createdAt: new Date().toISOString()
        };
        
        assignments.push(newAssignment);
        
        res.status(201).json({
            message: 'Assignment created successfully',
            assignment: newAssignment
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all assignments
app.get('/api/assignments', (req, res) => {
    res.json(assignments);
});

// Get assignment by ID
app.get('/api/assignments/:id', (req, res) => {
    const assignment = assignments.find(a => a.id === req.params.id);
    if (!assignment) {
        return res.status(404).json({ error: 'Assignment not found' });
    }
    res.json(assignment);
});

// Submit assignment (Student)
app.post('/api/submissions', upload.single('file'), async (req, res) => {
    try {
        const { studentId, assignmentId, text } = req.body;
        const file = req.file;
        
        if (!studentId || !assignmentId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        
        // Extract text from file if uploaded
        let submissionText = text || '';
        
        if (file) {
            if (file.mimetype === 'application/pdf') {
                const dataBuffer = fs.readFileSync(file.path);
                const pdfData = await pdfParse(dataBuffer);
                submissionText = pdfData.text;
            } else if (file.mimetype === 'text/plain') {
                submissionText = fs.readFileSync(file.path, 'utf8');
            }
        }
        
        if (!submissionText.trim()) {
            return res.status(400).json({ error: 'No text content provided' });
        }
        
        // Get existing submissions for this assignment for plagiarism check
        const assignmentSubmissions = submissions.filter(s => s.assignmentId === assignmentId);
        
        // AI Evaluation
        const plagiarismResult = AIEvaluator.checkPlagiarismRisk(submissionText, assignmentSubmissions);
        const feedbackResult = AIEvaluator.generateFeedback(submissionText);
        
        // Create submission record
        const newSubmission = {
            id: uuidv4(),
            studentId,
            assignmentId,
            text: submissionText,
            filePath: file ? file.path : null,
            submittedAt: new Date().toISOString(),
            plagiarismRisk: plagiarismResult.risk,
            feedback: feedbackResult.feedback_summary,
            score: feedbackResult.score,
            status: 'submitted'
        };
        
        submissions.push(newSubmission);
        
        // Clean up uploaded file
        if (file) {
            fs.unlinkSync(file.path);
        }
        
        res.status(201).json({
            submission_id: newSubmission.id,
            plagiarism_risk: newSubmission.plagiarismRisk,
            feedback_summary: newSubmission.feedback,
            score: newSubmission.score
        });
        
    } catch (error) {
        // Clean up file if error occurred
        if (req.file) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({ error: error.message });
    }
});

// Get all submissions
app.get('/api/submissions', (req, res) => {
    const { assignmentId, studentId } = req.query;
    
    let filteredSubmissions = submissions;
    
    if (assignmentId) {
        filteredSubmissions = filteredSubmissions.filter(s => s.assignmentId === assignmentId);
    }
    
    if (studentId) {
        filteredSubmissions = filteredSubmissions.filter(s => s.studentId === studentId);
    }
    
    res.json(filteredSubmissions);
});

// Get submission by ID
app.get('/api/submissions/:id', (req, res) => {
    const submission = submissions.find(s => s.id === req.params.id);
    if (!submission) {
        return res.status(404).json({ error: 'Submission not found' });
    }
    res.json(submission);
});

// Error handling middleware
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: err.message });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});