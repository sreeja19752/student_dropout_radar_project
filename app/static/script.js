
// ==========================================
// DASHBOARD DATA LOADING
// ==========================================

async function loadDashboard() {
    try {
        const response = await fetch("/api/dashboard");

        if (!response.ok) {
            throw new Error("Dashboard API request failed");
        }

        const data = await response.json();

        console.log("Dashboard data loaded:", data);

        const updateValue = (id, value) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        };

        updateValue("totalStudents", data.total_students);
        updateValue("dropoutStudents", data.dropout_students);
        updateValue("enrolledStudents", data.enrolled_students);
        updateValue("graduateStudents", data.graduate_students);

    } catch (error) {
        console.error("Dashboard loading error:", error);
    }
}


// ==========================================
// RANDOM FOREST PREDICTION
// ==========================================

async function predictStudent() {
    const studentIdInput = document.getElementById("studentId");
    const resultBox = document.getElementById("predictionResult");

    if (!studentIdInput || !resultBox) return;

    const studentId = studentIdInput.value.trim();

    if (!studentId || Number(studentId) < 1) {
        resultBox.innerHTML = `
            <p class="prediction-error">
                Please enter a valid student ID.
            </p>
        `;
        return;
    }

    resultBox.innerHTML = `
        <p>Analyzing student data...</p>
    `;

    try {
        const response = await fetch(
            `/api/prediction/${encodeURIComponent(studentId)}`,
            { method: "POST" }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || data.error || "Prediction failed"
            );
        }

        renderPrediction(data, resultBox);

    } catch (error) {
        console.error("Prediction error:", error);

        resultBox.innerHTML = `
            <p class="prediction-error">
                ${escapeHTML(error.message)}
            </p>
        `;
    }
}


// ==========================================
// DISPLAY RANDOM FOREST RESULT
// WITH ANIMATED PROBABILITY BARS
// ==========================================

function renderPrediction(data, resultBox) {

    const outcome = data.predicted_outcome;

    let outcomeClass = "unknown";

    if (outcome === "Dropout") {
        outcomeClass = "dropout";
    } else if (outcome === "Enrolled") {
        outcomeClass = "enrolled";
    } else if (outcome === "Graduate") {
        outcomeClass = "graduate";
    }

    const probabilities = [
        {
            name: "Dropout",
            value: data.dropout_probability,
            color: "dropout-fill",
            icon: "⚠"
        },
        {
            name: "Enrolled",
            value: data.enrolled_probability,
            color: "enrolled-fill",
            icon: "◈"
        },
        {
            name: "Graduate",
            value: data.graduate_probability,
            color: "graduate-fill",
            icon: "✦"
        }
    ];


    // CREATE PROBABILITY BARS

    const probabilityHTML = probabilities.map(item => {

        const value = Math.max(
            0,
            Math.min(100, Number(item.value) || 0)
        );

        return `
            <div class="prediction-probability-item">

                <div class="risk-progress-heading">

                    <span>
                        ${item.icon} ${item.name}
                    </span>

                    <strong>
                        ${value.toFixed(1)}%
                    </strong>

                </div>

                <div class="risk-progress-track">

                    <div
                        class="risk-progress-fill ${item.color} animated-ai-bar"
                        data-width="${value}"
                        style="width:0%">
                    </div>

                </div>

            </div>
        `;

    }).join("");


    // DISPLAY COMPLETE PREDICTION RESULT

    resultBox.innerHTML = `

        <div class="prediction-result-card">

            <div class="ai-result-header">

                <p class="eyebrow">
                    ✦ AI ANALYSIS COMPLETE
                </p>

                <span class="ai-complete-indicator">
                    ● ANALYSIS READY
                </span>

            </div>


            <h3>
                ${escapeHTML(data.student_name || "Student")}
            </h3>

            <p>
                Student ID:
                <strong>
                    ${escapeHTML(data.student_id ?? "N/A")}
                </strong>
            </p>


            <!-- PREDICTED OUTCOME -->

            <div class="prediction-outcome">

                <p class="eyebrow">
                    PREDICTED OUTCOME
                </p>

                <h2>

                    <span class="outcome-badge ${outcomeClass}">
                        ${escapeHTML(outcome || "Unknown")}
                    </span>

                </h2>

            </div>


            <!-- PROBABILITY DISTRIBUTION -->

            <div class="prediction-probabilities">

                <h3>Probability Distribution</h3>

                <div class="ai-probability-bars">
                    ${probabilityHTML}
                </div>

            </div>


            <!-- FOOTER -->

            <div class="ai-result-footer">

                <span>
                    ✦ Random Forest Intelligence
                </span>

                <p>
                    These are machine learning estimates,
                    not guaranteed future outcomes.
                </p>

            </div>

        </div>

    `;


    // ANIMATE BARS AFTER DISPLAYING RESULTS

    requestAnimationFrame(() => {

        resultBox
            .querySelectorAll(".animated-ai-bar")
            .forEach(bar => {

                const targetWidth = bar.dataset.width;

                bar.style.width = targetWidth + "%";

            });

    });

}


// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

window.showSection = function(sectionId, clickedLink) {

    document.querySelectorAll(".page-section").forEach(section => {
        section.hidden = true;
    });

    const selectedSection = document.getElementById(sectionId);

    if (!selectedSection) {
        console.error("Section not found:", sectionId);
        return;
    }

    selectedSection.hidden = false;

    document.querySelectorAll(".sidebar nav a").forEach(link => {
        link.classList.remove("active");
    });

    if (clickedLink) {
        clickedLink.classList.add("active");
    }

    history.replaceState(null, "", "#" + sectionId);

    if (sectionId === "students" && allStudents.length === 0) {
        loadStudents();
    }

};


// ==========================================
// HTML ESCAPING
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];

    });

}


// ==========================================
// STUDENT DATA
// ==========================================

let allStudents = [];

let currentStudentPage = 1;

const studentsPerPage = 50;


// ==========================================
// LOAD STUDENTS
// ==========================================

async function loadStudents() {

    const tableBody = document.getElementById("studentTableBody");

    if (!tableBody) return;

    tableBody.innerHTML = `
        <tr>
            <td colspan="5">Loading students...</td>
        </tr>
    `;

    try {

        const response = await fetch("/api/students");

        if (!response.ok) {
            throw new Error("Unable to load student records");
        }

        const data = await response.json();

        allStudents = Array.isArray(data)
            ? data
            : (data.students || []);

        currentStudentPage = 1;

        displayStudents();

        console.log("Students loaded:", allStudents.length);

    } catch (error) {

        console.error("Students loading error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="5">Unable to load students.</td>
            </tr>
        `;

    }

}


// ==========================================
// DISPLAY STUDENTS
// ==========================================

function displayStudents() {

    const tableBody = document.getElementById("studentTableBody");

    const searchInput = document.getElementById("studentSearch");

    const outcomeFilter = document.getElementById("outcomeFilter");

    if (!tableBody) return;

    const searchText = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    const selectedOutcome = outcomeFilter
        ? outcomeFilter.value
        : "All";


    const filteredStudents = allStudents.filter(student => {

        const name = String(student.student_name || "").toLowerCase();

        const id = String(student.id || "");

        const matchesSearch =
            name.includes(searchText) ||
            id.includes(searchText);

        const matchesOutcome =
            selectedOutcome === "All" ||
            String(student.target || "").toLowerCase() ===
            selectedOutcome.toLowerCase();

        return matchesSearch && matchesOutcome;

    });


    const totalPages = Math.max(
        1,
        Math.ceil(filteredStudents.length / studentsPerPage)
    );

    if (currentStudentPage > totalPages) {
        currentStudentPage = totalPages;
    }


    const start = (currentStudentPage - 1) * studentsPerPage;

    const pageStudents = filteredStudents.slice(
        start,
        start + studentsPerPage
    );


    if (pageStudents.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5">No students found.</td>
            </tr>
        `;

    } else {

        tableBody.innerHTML = pageStudents.map(student => `

            <tr>

                <td>
                    ${escapeHTML(student.id)}
                </td>

                <td>
                    ${escapeHTML(student.student_name || "N/A")}
                </td>

                <td>
                    ${escapeHTML(student.attendance_percentage ?? "N/A")}%
                </td>

                <td>
                    ${escapeHTML(student.age_at_enrollment ?? "N/A")}
                </td>

                <td>

                    <span>
                        ${escapeHTML(student.target || "Unknown")}
                    </span>

                    <button
                        type="button"
                        onclick="viewStudentProfile(${Number(student.id)})">
                        View Profile
                    </button>

                </td>

            </tr>

        `).join("");

    }


    // PAGINATION

    let pagination = document.getElementById("studentPagination");

    if (!pagination) {

        pagination = document.createElement("div");

        pagination.id = "studentPagination";

        const contentCard = document.querySelector(
            "#students .content-card"
        );

        if (contentCard) {
            contentCard.appendChild(pagination);
        }

    }

    if (!pagination) return;


    pagination.innerHTML = `

        <span class="pagination-info">

            Showing
            ${filteredStudents.length === 0 ? 0 : start + 1}

            to
            ${Math.min(start + studentsPerPage, filteredStudents.length)}

            of
            ${filteredStudents.length}
            students

        </span>


        <div class="pagination-buttons">

            <button
                id="previousStudents"
                ${currentStudentPage === 1 ? "disabled" : ""}>
                Previous
            </button>

            <span>
                Page ${currentStudentPage} of ${totalPages}
            </span>

            <button
                id="nextStudents"
                ${currentStudentPage === totalPages ? "disabled" : ""}>
                Next
            </button>

        </div>

    `;


    document.getElementById("previousStudents").addEventListener(
        "click",
        () => {

            if (currentStudentPage > 1) {

                currentStudentPage--;

                displayStudents();

            }

        }
    );


    document.getElementById("nextStudents").addEventListener(
        "click",
        () => {

            if (currentStudentPage < totalPages) {

                currentStudentPage++;

                displayStudents();

            }

        }
    );

}


// ==========================================
// STUDENT PROFILE
// ==========================================

window.viewStudentProfile = async function(studentId) {

    const contentCard = document.querySelector(
        "#students .content-card"
    );

    if (!contentCard) return;


    let profileBox = document.getElementById("studentProfile");

    if (!profileBox) {

        profileBox = document.createElement("div");

        profileBox.id = "studentProfile";

        contentCard.appendChild(profileBox);

    }


    profileBox.innerHTML = `
        <p>Loading student profile...</p>
    `;

    profileBox.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });


    try {

        const response = await fetch(
            `/api/students/${studentId}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "Student profile not found"
            );
        }


        const academic = data.academic_details || {};

        const first = academic.first_semester || {};

        const second = academic.second_semester || {};

        const personal = data.personal_details || {};


        const displayValue = value =>
            value === null || value === undefined
                ? "N/A"
                : escapeHTML(value);


        // RISK CALCULATION

        const attendance =
            Number(data.attendance_percentage) || 0;

        const firstGrade =
            Number(first.grade) || 0;

        const secondGrade =
            Number(second.grade) || 0;

        const firstApproved =
            Number(first.approved) || 0;

        const secondApproved =
            Number(second.approved) || 0;

        const firstEnrolled =
            Number(first.enrolled) || 0;

        const secondEnrolled =
            Number(second.enrolled) || 0;


        const averageGrade =
            (firstGrade + secondGrade) / 2;

        const totalEnrolled =
            firstEnrolled + secondEnrolled;

        const totalApproved =
            firstApproved + secondApproved;

        const approvalRate = totalEnrolled > 0
            ? (totalApproved / totalEnrolled) * 100
            : 0;


        let riskLevel = "Low Risk";

        let riskClass = "graduate";

        let riskExplanation =
            "The available indicators show comparatively better performance.";


        if (
            attendance < 60 ||
            averageGrade < 5 ||
            approvalRate < 30
        ) {

            riskLevel = "High Risk";

            riskClass = "dropout";

            riskExplanation =
                "Low attendance or weak academic performance requires attention.";

        } else if (
            attendance < 75 ||
            averageGrade < 10 ||
            approvalRate < 60
        ) {

            riskLevel = "Medium Risk";

            riskClass = "enrolled";

            riskExplanation =
                "Some academic indicators need monitoring and support.";

        }


        // PROFILE HTML

        profileBox.innerHTML = `

            <div class="prediction-result-card">

                <p class="eyebrow">
                    STUDENT PROFILE
                </p>

                <h3>
                    ${displayValue(data.student_name)}
                </h3>

                <p>
                    Student ID: ${displayValue(data.id)}
                </p>


                <div class="prediction-outcome">

                    <p class="eyebrow">
                        CURRENT OUTCOME
                    </p>

                    <h2>
                        ${displayValue(data.target)}
                    </h2>

                </div>


                <!-- RULE-BASED RISK ASSESSMENT -->

                <div class="prediction-outcome">

                    <p class="eyebrow">
                        STUDENT RISK ASSESSMENT
                    </p>

                    <h2>

                        <span class="outcome-badge ${riskClass}">
                            ${riskLevel}
                        </span>

                    </h2>

                    <p>${riskExplanation}</p>


                    <div class="prediction-probabilities">

                        <p>
                            Attendance
                            <strong>${attendance.toFixed(1)}%</strong>
                        </p>

                        <p>
                            Average Semester Grade
                            <strong>${averageGrade.toFixed(2)}</strong>
                        </p>

                        <p>
                            Unit Approval Rate
                            <strong>${approvalRate.toFixed(1)}%</strong>
                        </p>

                    </div>


                    <p class="subtitle">
                        This is a rule-based screening indicator,
                        not a machine learning prediction.
                    </p>

                </div>


                <!-- RANDOM FOREST AI PREDICTION -->

                <div class="prediction-outcome">

                    <p class="eyebrow">
                        RANDOM FOREST AI ANALYSIS
                    </p>

                    <p>
                        Run the trained machine learning model to estimate
                        this student's academic outcome.
                    </p>

                    <button
                        type="button"
                        onclick="runProfilePrediction(${Number(data.id)})">

                        Run AI Prediction

                    </button>

                    <div id="profileAIPrediction"></div>

                </div>


                <!-- PERSONAL INFORMATION -->

                <h3>Personal Information</h3>

                <div class="prediction-probabilities">

                    <p>
                        Age
                        <strong>
                            ${displayValue(personal.age_at_enrollment)}
                        </strong>
                    </p>

                    <p>
                        Gender Code
                        <strong>
                            ${displayValue(personal.gender)}
                        </strong>
                    </p>

                    <p>
                        Marital Status Code
                        <strong>
                            ${displayValue(personal.marital_status)}
                        </strong>
                    </p>

                    <p>
                        Scholarship Holder
                        <strong>
                            ${displayValue(personal.scholarship_holder)}
                        </strong>
                    </p>

                    <p>
                        Tuition Fees Up To Date
                        <strong>
                            ${displayValue(personal.tuition_fees_up_to_date)}
                        </strong>
                    </p>

                    <p>
                        Debtor
                        <strong>
                            ${displayValue(personal.debtor)}
                        </strong>
                    </p>

                    <p>
                        Attendance
                        <strong>
                            ${displayValue(data.attendance_percentage)}%
                        </strong>
                    </p>

                </div>


                <!-- ACADEMIC INFORMATION -->

                <h3>Academic Information</h3>

                <div class="prediction-probabilities">

                    <p>
                        Course Code
                        <strong>
                            ${displayValue(academic.course)}
                        </strong>
                    </p>

                    <p>
                        Admission Grade
                        <strong>
                            ${displayValue(academic.admission_grade)}
                        </strong>
                    </p>

                    <p>
                        Previous Qualification Grade
                        <strong>
                            ${displayValue(academic.previous_qualification_grade)}
                        </strong>
                    </p>

                </div>


                <!-- FIRST SEMESTER -->

                <h3>First Semester</h3>

                <div class="prediction-probabilities">

                    <p>
                        Enrolled Units
                        <strong>${displayValue(first.enrolled)}</strong>
                    </p>

                    <p>
                        Evaluations
                        <strong>${displayValue(first.evaluations)}</strong>
                    </p>

                    <p>
                        Approved Units
                        <strong>${displayValue(first.approved)}</strong>
                    </p>

                    <p>
                        Grade
                        <strong>${displayValue(first.grade)}</strong>
                    </p>

                </div>


                <!-- SECOND SEMESTER -->

                <h3>Second Semester</h3>

                <div class="prediction-probabilities">

                    <p>
                        Enrolled Units
                        <strong>${displayValue(second.enrolled)}</strong>
                    </p>

                    <p>
                        Evaluations
                        <strong>${displayValue(second.evaluations)}</strong>
                    </p>

                    <p>
                        Approved Units
                        <strong>${displayValue(second.approved)}</strong>
                    </p>

                    <p>
                        Grade
                        <strong>${displayValue(second.grade)}</strong>
                    </p>

                </div>


                <button
                    type="button"
                    onclick="closeStudentProfile()">

                    Close Profile

                </button>

            </div>

        `;

    } catch (error) {

        console.error("Student profile error:", error);

        profileBox.innerHTML = `

            <p class="prediction-error">
                ${escapeHTML(error.message)}
            </p>

            <button
                type="button"
                onclick="closeStudentProfile()">

                Close

            </button>

        `;

    }

};


// ==========================================
// RUN AI PREDICTION FROM STUDENT PROFILE
// ==========================================

window.runProfilePrediction = async function(studentId) {

    const resultBox = document.getElementById(
        "profileAIPrediction"
    );

    if (!resultBox) return;


    resultBox.innerHTML = `
        <p>Random Forest is analyzing this student...</p>
    `;


    try {

        const response = await fetch(
            `/api/prediction/${studentId}`,
            { method: "POST" }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "AI prediction failed"
            );
        }

        renderPrediction(data, resultBox);

    } catch (error) {

        console.error("Profile AI prediction error:", error);

        resultBox.innerHTML = `
            <p class="prediction-error">
                ${escapeHTML(error.message)}
            </p>
        `;

    }

};


// ==========================================
// CLOSE STUDENT PROFILE
// ==========================================

window.closeStudentProfile = function() {

    const profileBox = document.getElementById(
        "studentProfile"
    );

    if (profileBox) {
        profileBox.remove();
    }

};


// ==========================================
// SEARCH AND FILTER
// ==========================================

document.getElementById("studentSearch")?.addEventListener(
    "input",
    () => {

        currentStudentPage = 1;

        displayStudents();

    }
);


document.getElementById("outcomeFilter")?.addEventListener(
    "change",
    () => {

        currentStudentPage = 1;

        displayStudents();

    }
);


// ==========================================
// LOAD DATA WHEN PAGE OPENS
// ==========================================

document.addEventListener("DOMContentLoaded", function() {

    loadDashboard();

    loadStudents();

});

// ==========================================
// RISK ANALYSIS DATA LOADING
// ==========================================

async function loadRiskAnalysis() {

    try {

        const response = await fetch("/api/risk-analysis");

        if (!response.ok) {
            throw new Error("Risk Analysis API request failed");
        }

        const data = await response.json();

        console.log("Risk Analysis loaded:", data);

        const updateValue = (id, value) => {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = value;
            }
        };

        const updateBar = (id, percentage) => {

            const element = document.getElementById(id);

            if (element) {

                const value = Math.max(
                    0,
                    Math.min(100, Number(percentage) || 0)
                );

                element.style.width = value + "%";
            }
        };


        // STUDENT COUNTS

        updateValue(
            "riskTotalStudents",
            Number(data.total_students).toLocaleString()
        );

        updateValue(
            "riskDropoutCount",
            Number(data.dropout_students).toLocaleString()
        );

        updateValue(
            "riskEnrolledCount",
            Number(data.enrolled_students).toLocaleString()
        );

        updateValue(
            "riskGraduateCount",
            Number(data.graduate_students).toLocaleString()
        );


        // PERCENTAGES

        const dropoutPercentage = Number(data.dropout_percentage) || 0;
        const enrolledPercentage = Number(data.enrolled_percentage) || 0;
        const graduatePercentage = Number(data.graduate_percentage) || 0;

        updateValue(
            "riskDropoutPercentage",
            dropoutPercentage.toFixed(2) + "% of students"
        );

        updateValue(
            "riskEnrolledPercentage",
            enrolledPercentage.toFixed(2) + "% of students"
        );

        updateValue(
            "riskGraduatePercentage",
            graduatePercentage.toFixed(2) + "% of students"
        );


        // PROGRESS BAR LABELS

        updateValue(
            "riskDropoutProgressText",
            dropoutPercentage.toFixed(2) + "%"
        );

        updateValue(
            "riskEnrolledProgressText",
            enrolledPercentage.toFixed(2) + "%"
        );

        updateValue(
            "riskGraduateProgressText",
            graduatePercentage.toFixed(2) + "%"
        );


        // ANIMATE PROGRESS BARS

        requestAnimationFrame(() => {

            updateBar(
                "riskDropoutProgress",
                dropoutPercentage
            );

            updateBar(
                "riskEnrolledProgress",
                enrolledPercentage
            );

            updateBar(
                "riskGraduateProgress",
                graduatePercentage
            );

        });

        console.log("Risk Analysis updated successfully.");

    } catch (error) {

        console.error("Risk Analysis error:", error);

    }

}


// ==========================================
// LOAD RISK ANALYSIS WHEN OPENING PAGE
// ==========================================

const originalShowSection = window.showSection;

window.showSection = function(sectionId, clickedLink) {

    originalShowSection(sectionId, clickedLink);

    if (sectionId === "risk") {
        loadRiskAnalysis();
    }

};
