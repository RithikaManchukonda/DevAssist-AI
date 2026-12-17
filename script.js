
/* =========================================
   DEVASSIST AI - MAIN JAVASCRIPT
========================================= */


/* =========================================
   1. PAGE NAVIGATION
========================================= */

function showPage(pageId, clickedButton) {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.remove("active");
    });

    if (clickedButton && clickedButton.classList.contains("nav-item")) {
        clickedButton.classList.add("active");
    } else {
        document.querySelectorAll(".nav-item").forEach(button => {
            const action = button.getAttribute("onclick");

            if (action && action.includes(`'${pageId}'`)) {
                button.classList.add("active");
            }
        });
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

window.showPage = showPage;


/* =========================================
   2. RESULT DISPLAY
========================================= */

function displayResult(elementId, message) {

    const result = document.getElementById(elementId);

    if (!result) return;

    result.textContent = message;
    result.style.display = "block";
}


/* =========================================
   3. DOCUMENTATION ASSISTANT
========================================= */


async function askDocument() {

    const file = document.getElementById("documentFile").files[0];
    const question = document.getElementById("documentQuestion").value.trim();
    const resultBox = document.getElementById("documentResult");

    if (!file || !question) {
        alert("Please upload a document and enter your question.");
        return;
    }

    // Supported document formats
    const allowedTypes = [".pdf", ".docx", ".txt"];
    const extension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();

    if (!allowedTypes.includes(extension)) {
        alert("Please upload a PDF, DOCX or TXT file.");
        return;
    }

    // Maximum file size: 10 MB
    if (file.size > 100 * 1024 * 1024) {
        alert("File size must be less than 100 MB.");
        return;
    }

    resultBox.innerHTML = "<p>Uploading and analyzing your document... Please wait.</p>";

    try {

        const formData = new FormData();

        formData.append("file", file);
        formData.append("question", question);

        const response = await fetch("https://devassist-ai-k6ij.onrender.com/ask-document", {
    method: "POST",
    body: formData
});

        const data = await response.json();

        if (!response.ok || data.status !== "success") {
            throw new Error(data.detail || data.message || "Document analysis failed.");
        }

        resultBox.innerHTML = marked.parse(data.answer);

    } catch (error) {

        console.error("Document Assistant Error:", error);

        resultBox.innerHTML =
            "<p>Unable to analyze the document. Please check your backend connection and try again.</p>";
    }
}

/* =========================================
   4. AI CODE REVIEWER
========================================= */

function reviewCode() {

    const language = document.getElementById("programmingLanguage").value;
    const code = document.getElementById("sourceCode").value.trim();

    if (!code) {
        alert("Please enter your source code.");
        return;
    }

    displayResult(
        "codeResult",
        "CODE RECEIVED SUCCESSFULLY\n\n" +
        "Language: " + language +
        "\nCharacters: " + code.length +
        "\nLines: " + code.split("\n").length +
        "\n\nAI code analysis will be connected through the Python backend."
    );
}


/* =========================================
   5. TEST CASE GENERATOR
========================================= */


async function generateTests() {

    const feature = document.getElementById("featureDescription").value.trim();
    const resultBox = document.getElementById("testResult");

    if (!feature) {
        alert("Please describe your feature.");
        return;
    }

    resultBox.innerHTML = "<p>Generating AI test cases... Please wait.</p>";

    try {
        const response = await fetch("https://devassist-ai-k6ij.onrender.com/generate-tests", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                feature: feature
            })
        });

        const data = await response.json();

        if (!response.ok || data.status !== "success") {
            throw new Error(data.detail || data.message || "Unable to generate test cases.");
        }

        resultBox.innerHTML = marked.parse(data.test_cases);

    } catch (error) {
        console.error("Test Case Generator Error:", error);
        resultBox.innerHTML = "<p>Unable to generate test cases. Check whether the Python backend is running.</p>";
    }
}


/* =========================================
   6. RESUME FILE EXTRACTION
========================================= */

async function loadResumeFile(file) {

    const resumeText = document.getElementById("resumeText");
    const extension = file.name.split(".").pop().toLowerCase();

    try {

        if (extension === "txt") {

            resumeText.value = await file.text();

        } else if (extension === "pdf") {

            const pdfjsLib = await import(
                "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs"
            );

            pdfjsLib.GlobalWorkerOptions.workerSrc =
                "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";

            const buffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;

            let extractedText = "";

            for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {

                const page = await pdf.getPage(pageNumber);
                const content = await page.getTextContent();

                const lines = {};

                content.items.forEach(item => {

                    if (!item.str.trim()) return;

                    const y = Math.round(item.transform[5] / 2) * 2;

                    if (!lines[y]) lines[y] = [];

                    lines[y].push({
                        x: item.transform[4],
                        text: item.str
                    });
                });

                Object.keys(lines)
                    .sort((a, b) => Number(b) - Number(a))
                    .forEach(y => {

                        const line = lines[y]
                            .sort((a, b) => a.x - b.x)
                            .map(item => item.text)
                            .join(" ");

                        extractedText += line.trim() + "\n";
                    });

                extractedText += "\n";
            }

            resumeText.value = extractedText;

        } else if (extension === "docx") {

            if (!window.mammoth) {

                await new Promise((resolve, reject) => {

                    const script = document.createElement("script");

                    script.src =
                        "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js";

                    script.onload = resolve;
                    script.onerror = reject;

                    document.head.appendChild(script);
                });
            }

            const buffer = await file.arrayBuffer();

            const result = await window.mammoth.extractRawText({
                arrayBuffer: buffer
            });

            resumeText.value = result.value;

        } else {

            alert("Please upload a PDF, DOCX or TXT file.");
            return;
        }

        if (resumeText.value.trim()) {
            alert("Resume text extracted successfully!");
        }

    } catch (error) {

        console.error("Resume extraction error:", error);

        alert("Could not extract this file. Try another file or paste your resume text manually.");
    }
}


const resumeFileInput = document.getElementById("resumeFile");

if (resumeFileInput) {

    resumeFileInput.addEventListener("change", async function () {

        const file = this.files[0];

        if (!file) return;

        await loadResumeFile(file);
    });
}


/* =========================================
   7. TECHNICAL KEYWORD EXTRACTION
========================================= */

function extractKeywords(text) {

    const technicalKeywords = [

        // Programming Languages
        "java", "python", "c", "c++", "c#",
        "javascript", "typescript",

        // Web Technologies
        "html", "css", "react", "angular",
        "node.js", "express.js",

        // Database
        "sql", "mysql", "mongodb", "postgresql",
        "dbms", "jdbc", "spring boot", "spring",

        // Core Computer Science
        "oops", "oop", "dsa",
        "data structures", "algorithms",
        "operating systems", "computer networks",
        "time complexity", "space complexity",
        "algorithm design",

        // Tools and Platforms
        "git", "github", "eclipse", "vscode",
        "aws", "azure", "cloud computing",

        // AI and Data
        "machine learning", "artificial intelligence",
        "generative ai", "llm", "llms",
        "prompt engineering", "data analytics",
        "power bi", "excel",

        // Software Engineering
        "rest api", "api",
        "testing", "software testing",
        "debugging", "software development",
        "troubleshooting", "code optimization",
        "error handling", "root cause analysis",

        // Problem Solving Skills
        "problem solving",
        "problem-solving",
        "problem solving skills",
        "problem-solving skills",
        "analytical thinking",
        "analytical skills",
        "analytical problem solving",
        "analytical problem-solving",
        "critical thinking",
        "logical thinking",
        "logical reasoning",
        "decision making",
        "coding"
    ];

    const normalizedText = text.toLowerCase();

    const foundKeywords = technicalKeywords.filter(keyword => {

        const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const regex = new RegExp(
            `(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`,
            "i"
        );

        return regex.test(normalizedText);
    });

    return [...new Set(foundKeywords)];
}


/* =========================================
   8. WEIGHTED ATS RESUME ANALYSIS
========================================= */

function analyzeResume() {

    const resume = document.getElementById("resumeText").value.trim();

    const jobDescription =
        document.getElementById("jobDescription").value.trim();

    if (!resume || !jobDescription) {
        alert("Please upload or enter your resume and job description.");
        return;
    }

    if (resume.length < 50 || jobDescription.length < 50) {
        alert("Please provide more detailed resume and job description text.");
        return;
    }

    const jdKeywords = extractKeywords(jobDescription);

    if (!jdKeywords.length) {
        alert("Unable to identify job description keywords.");
        return;
    }

    const resumeLower = resume.toLowerCase();

    const categories = {

        "Programming Languages": {
            weight: 25,
            skills: [
                "java", "python", "c", "c++", "c#",
                "javascript", "typescript"
            ]
        },

        "Database": {
            weight: 15,
            skills: [
                "sql", "mysql", "mongodb", "postgresql", "dbms"
            ]
        },

        "Web Technologies": {
            weight: 15,
            skills: [
                "html", "css", "react", "angular",
                "node.js", "express.js"
            ]
        },

        "Core CS Concepts": {
            weight: 20,
            skills: [
                "oops", "oop", "dsa", "data structures",
                "algorithms", "operating systems",
                "computer networks", "time complexity",
                "space complexity", "algorithm design"
            ]
        },

        "Tools and Platforms": {
            weight: 10,
            skills: [
                "git", "github", "eclipse", "vscode",
                "aws", "azure", "cloud computing"
            ]
        },

        "Problem-Solving Skills": {
            weight: 10,
            skills: [
                "problem solving", "problem-solving",
                "problem solving skills", "problem-solving skills",
                "analytical thinking", "analytical skills",
                "analytical problem solving",
                "analytical problem-solving",
                "critical thinking", "logical thinking",
                "logical reasoning", "decision making",
                "troubleshooting", "root cause analysis",
                "coding"
            ]
        },

        "Other Technical Skills": {
            weight: 5,
            skills: [
                "jdbc", "spring boot", "spring",
                "machine learning", "artificial intelligence",
                "generative ai", "llm", "llms",
                "prompt engineering", "data analytics",
                "power bi", "excel", "rest api", "api",
                "testing", "software testing", "debugging",
                "software development", "code optimization",
                "error handling"
            ]
        }
    };

    const matchedKeywords = [];
    const missingKeywords = [];
    const categoryResults = {};

    jdKeywords.forEach(keyword => {

        let categoryName = "Other Technical Skills";

        for (const [name, data] of Object.entries(categories)) {

            if (data.skills.includes(keyword)) {
                categoryName = name;
                break;
            }
        }

        if (!categoryResults[categoryName]) {
            categoryResults[categoryName] = {
                total: 0,
                matched: 0,
                weight: categories[categoryName].weight
            };
        }

        categoryResults[categoryName].total++;

        const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const pattern = new RegExp(
            `(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`,
            "i"
        );

        if (pattern.test(resumeLower)) {

            matchedKeywords.push(keyword);
            categoryResults[categoryName].matched++;

        } else {

            missingKeywords.push(keyword);
        }
    });

    // Calculate weighted score using active JD categories.

    const activeCategories = Object.values(categoryResults);

    const totalWeight = activeCategories.reduce(
        (sum, category) => sum + category.weight, 0
    );

    const weightedTotal = activeCategories.reduce(
        (sum, category) => {

            return sum +
                (category.matched / category.total) * category.weight;

        },
        0
    );

    const score = totalWeight > 0
        ? Math.round((weightedTotal / totalWeight) * 100)
        : 0;

    displayATSScore(
        score,
        matchedKeywords,
        missingKeywords,
        categoryResults
    );
}


/* =========================================
   9. ATS RESULT GENERATION
========================================= */

function displayATSScore(score, matched, missing, categoryResults) {

    const result = document.getElementById("atsResult");

    if (!result) return;

    const escapeHTML = (text) =>
        String(text).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);

    // Matched keyword tags

    const matchedHTML = matched.map(word => `
        <span class="ats-tag matched">${escapeHTML(word)}</span>
    `).join("");

    // Missing keyword checkboxes

    const missingHTML = missing.map(word => `
        <label class="ats-select-item">
            <input type="checkbox" class="missing-keyword"
                value="${escapeHTML(word)}">
            <span>${escapeHTML(word)}</span>
        </label>
    `).join("");

    // Category-wise analysis

    const categoryHTML = Object.entries(categoryResults)
        .map(([name, data]) => {

            const percentage = data.total > 0
                ? Math.round((data.matched / data.total) * 100)
                : 0;

            return `
                <div class="ats-category-item">

                    <div class="ats-category-heading">
                        <strong>${escapeHTML(name)}</strong>
                        <span>${percentage}%</span>
                    </div>

                    <div class="ats-progress">
                        <div class="ats-progress-fill"
                             style="width:${percentage}%">
                        </div>
                    </div>

                    <small>
                        ${data.matched} of ${data.total} skills matched
                    </small>

                </div>
            `;
        }).join("");


    result.innerHTML = `

        <div class="ats-report">

            <h2>Resume Analysis Report</h2>

            <!-- Overall ATS Score -->

            <div class="ats-score-card">

                <p>Weighted Technical Skill Match</p>

                <div class="ats-score">${score}%</div>

                <div class="ats-progress">
                    <div class="ats-progress-fill"
                         style="width:${Math.max(0, Math.min(100, score))}%">
                    </div>
                </div>

            </div>


            <!-- Category-wise Analysis -->

            <div class="ats-section">

                <h3>Category-wise Skill Analysis</h3>

                <div class="ats-category-list">
                    ${categoryHTML}
                </div>

            </div>


            <!-- Matched Keywords -->

            <div class="ats-section">

                <h3>Matched Keywords (${matched.length})</h3>

                <div class="ats-tags">
                    ${matchedHTML || "None found"}
                </div>

            </div>


            <!-- Missing Keywords -->

            <div class="ats-section">

                <h3>Missing Keywords (${missing.length})</h3>

                <p>Select only skills you genuinely know.</p>

                <div class="ats-keyword-list">
                    ${missingHTML || "No missing keywords"}
                </div>

                <button type="button" id="addKeywordsBtn">
                    Add Selected Keywords
                </button>

            </div>


            <!-- Updated Resume -->

            <div class="ats-section">

                <h3>Updated Resume Text</h3>

                <textarea id="updatedResume"
                    rows="12"
                    placeholder="Your resume will appear here..."></textarea>

                <button type="button" id="downloadResumeBtn">
                    Download Updated Resume (PDF)
                </button>

            </div>


            <p class="ats-disclaimer">
                This is a custom weighted technical keyword comparison,
                not an official ATS score. Only add skills that accurately
                represent your abilities.
            </p>

        </div>
    `;


    const resumeInput = document.getElementById("resumeText");
    const updatedResume = document.getElementById("updatedResume");

    updatedResume.value = resumeInput.value;


    /* =====================================
       ADD SELECTED KEYWORDS
       INSIDE TECHNICAL SKILLS
    ===================================== */

    document.getElementById("addKeywordsBtn").addEventListener("click", () => {

        const selected = [
            ...document.querySelectorAll(".missing-keyword:checked")
        ].map(input => input.value);

        if (selected.length === 0) {
            alert("Please select at least one keyword.");
            return;
        }

        let resume = updatedResume.value;

        const headingPattern = /TECHNICAL SKILLS/i;
        const headingMatch = resume.match(headingPattern);

        if (!headingMatch) {
            alert("Technical Skills section was not found.");
            return;
        }

        const additions = selected.filter(keyword =>
            !resume.toLowerCase().includes(keyword.toLowerCase())
        );

        if (additions.length === 0) {
            alert("Selected technologies are already present.");
            return;
        }

        const categories = {

            "Programming Languages": [
                "java", "python", "c", "c++", "c#",
                "javascript", "typescript"
            ],

            "Web Technologies": [
                "html", "css", "react", "angular",
                "node.js", "express.js"
            ],

            "Database": [
                "sql", "mysql", "mongodb", "postgresql", "dbms"
            ],

            "Core Concepts": [
                "oops", "oop", "dsa", "data structures",
                "algorithms", "operating systems",
                "computer networks", "time complexity",
                "space complexity", "algorithm design"
            ],

            "Tools": [
                "git", "github", "vscode", "eclipse", "aws", "azure"
            ],

            "Problem-Solving Skills": [
                "problem solving", "problem-solving",
                "problem solving skills", "problem-solving skills",
                "analytical thinking", "analytical skills",
                "analytical problem solving",
                "analytical problem-solving",
                "critical thinking", "logical thinking",
                "logical reasoning", "decision making",
                "troubleshooting", "root cause analysis", "coding"
            ],

            "Other Technical Skills": [
                "jdbc", "spring boot", "spring",
                "cloud computing", "machine learning",
                "artificial intelligence", "generative ai",
                "llm", "llms", "prompt engineering",
                "data analytics", "power bi", "excel",
                "rest api", "api", "testing", "software testing",
                "debugging", "software development",
                "code optimization", "error handling"
            ]
        };

        const grouped = {};

        additions.forEach(keyword => {

            let category = "Other Technical Skills";

            for (const [name, technologies] of Object.entries(categories)) {

                if (technologies.includes(keyword.toLowerCase())) {
                    category = name;
                    break;
                }
            }

            if (!grouped[category]) {
                grouped[category] = [];
            }

            grouped[category].push(keyword);
        });

        const formattedSkills = Object.entries(grouped)
            .map(([category, skills]) =>
                `${category}: ${skills.join(", ")}`
            )
            .join("\n");

        const start = headingMatch.index + headingMatch[0].length;

        const nextSection = resume.slice(start).search(
            /\n[A-Z][A-Z &/()-]{3,}\s*(?:\n|$)/
        );

        const insertAt = nextSection === -1
            ? resume.length
            : start + nextSection;

        resume =
            resume.slice(0, insertAt).trimEnd() +
            "\n" + formattedSkills + "\n" +
            resume.slice(insertAt);

        updatedResume.value = resume;

        alert("Selected technologies added inside Technical Skills!");
    });


    /* =====================================
       DOWNLOAD UPDATED RESUME AS PDF
    ===================================== */

    document.getElementById("downloadResumeBtn").addEventListener("click", async () => {

        const content = updatedResume.value.trim();

        if (!content) {
            alert("Your resume is empty.");
            return;
        }

        try {

            if (!window.jspdf) {

                await new Promise((resolve, reject) => {

                    const script = document.createElement("script");

                    script.src =
                        "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";

                    script.onload = resolve;
                    script.onerror = reject;

                    document.head.appendChild(script);
                });
            }

            const { jsPDF } = window.jspdf;

            const pdf = new jsPDF("p", "mm", "a4");

            const pageWidth = 210;
            const pageHeight = 297;
            const margin = 17;
            const usableWidth = pageWidth - margin * 2;

            let y = 17;

            const lines = content.split(/\r?\n/);

            pdf.setTextColor(25, 25, 25);

            lines.forEach((line, index) => {

                const text = line.trim();

                if (!text) {
                    y += 2;
                    return;
                }

                if (index === 0) {

                    pdf.setFont("times", "bold");
                    pdf.setFontSize(16);

                    pdf.text(text, pageWidth / 2, y, {
                        align: "center"
                    });

                    y += 7;
                    return;
                }

                if (index <= 2 &&
                    !/^[A-Z][A-Z &/()-]{3,}$/.test(text)) {

                    pdf.setFont("times", "normal");
                    pdf.setFontSize(9);

                    pdf.text(text, pageWidth / 2, y, {
                        align: "center"
                    });

                    y += 4;
                    return;
                }

                if (/^[A-Z][A-Z &/()-]{3,}$/.test(text)) {

                    y += 3;

                    pdf.setFont("times", "bold");
                    pdf.setFontSize(11);

                    pdf.text(text, margin, y);

                    y += 2;

                    pdf.setLineWidth(0.3);

                    pdf.line(
                        margin,
                        y,
                        pageWidth - margin,
                        y
                    );

                    y += 4;
                    return;
                }

                pdf.setFont("times", "normal");
                pdf.setFontSize(9.5);

                const isBullet = /^[•*-]\s*/.test(text);

                const cleanText = text.replace(/^[•*-]\s*/, "");

                const wrappedLines = pdf.splitTextToSize(
                    cleanText,
                    usableWidth - (isBullet ? 4 : 0)
                );

                wrappedLines.forEach(part => {

                    if (y > pageHeight - 17) {
                        pdf.addPage();
                        y = 17;
                    }

                    pdf.text(
                        (isBullet ? "- " : "") + part,
                        margin + (isBullet ? 2 : 0),
                        y
                    );

                    y += 4.5;
                });

            });

            pdf.save("Rithika_Updated_Resume.pdf");

            alert("Your updated resume PDF has been downloaded!");

        } catch (error) {

            console.error("PDF generation error:", error);

            alert("PDF generation failed. Please check your internet connection and try again.");
        }

    });


    result.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


/* =========================================
   10. INITIAL PAGE SETUP
========================================= */

// Firebase authentication is handled separately
// by firebase-auth.js.

console.log("DevAssist AI JavaScript loaded successfully.");

/* =========================================
   AI CODE REVIEWER - GROQ API
========================================= */

async function reviewCode() {

    const language = document.getElementById("programmingLanguage").value;
    const code = document.getElementById("sourceCode").value.trim();
    const resultBox = document.getElementById("codeResult");

    if (!code) {
        alert("Please enter your code first.");
        return;
    }

    resultBox.textContent = "AI is reviewing your code... Please wait.";

    try {

        const response = await fetch("https://devassist-ai-k6ij.onrender.com/review-code", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                language: language,
                code: code
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Code review failed.");
        }

        if (data.status === "success") {
            resultBox.innerHTML = marked.parse(data.review);
        } else {
            throw new Error(data.message || "Unable to review code.");
        }

    } catch (error) {

        console.error("Code Review Error:", error);

        resultBox.textContent =
            "Unable to connect to AI backend. Make sure FastAPI is running.\n\n" +
            error.message;
    }
}
