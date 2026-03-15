// ======================================
// API CONFIG
// ======================================

const API_URL = "http://127.0.0.1:5000";


// ======================================
// NAVIGATION SYSTEM
// ======================================

function showSection(sectionId) {

    const sections = document.querySelectorAll(".content-section");

    sections.forEach(section => {
        section.style.display = "none";
    });

    document.getElementById(sectionId).style.display = "block";
}


// ======================================
// CHAT SYSTEM
// ======================================

const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");


// ======================================
// ADD MESSAGE
// ======================================

function addMessage(sender, text) {

    const div = document.createElement("div");

    div.className = sender === "User" ? "user-message" : "ai-message";

    div.innerHTML = `<b>${sender}:</b> ${text}`;

    chatBox.appendChild(div);

    chatBox.scrollTop = chatBox.scrollHeight;
}


// ======================================
// TYPING ANIMATION
// ======================================

function typeMessage(text) {

    const div = document.createElement("div");

    div.className = "ai-message";

    chatBox.appendChild(div);

    let i = 0;

    function typing() {

        if (i < text.length) {

            div.innerHTML += text.charAt(i);

            i++;

            setTimeout(typing, 15);

        }

    }

    typing();

}


// ======================================
// SEND MESSAGE
// ======================================

async function sendMessage() {

    const query = userInput.value.trim();

    if (!query) return;

    addMessage("User", query);

    saveHistory(query);

    userInput.value = "";

    addMessage("AI", "Analyzing legal sections...");

    try {

        const response = await fetch(`${API_URL}/chat`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                query: query
            })

        });

        const data = await response.json();

        if (!data.results || data.results.length === 0) {

            typeMessage("No relevant law found.");

            return;

        }

        let reply = "";

        data.results.forEach(law => {

            reply += `
⚖ Section ${law.section_number}

${law.title}

${law.content}

Explanation:
This law applies when the described action violates provisions defined in the Bharatiya Nyaya Sanhita.

--------------------------------

`;

        });

        typeMessage(reply);

    }

    catch(error){

        console.error(error);

        typeMessage("Backend server not responding.");

    }

}


// ======================================
// ENTER KEY SUPPORT
// ======================================

function handleKey(event){

    if(event.key === "Enter"){

        sendMessage();

    }

}


// ======================================
// CHAT HISTORY
// ======================================

function saveHistory(query){

    let history = JSON.parse(localStorage.getItem("chatHistory")) || [];

    history.push(query);

    localStorage.setItem("chatHistory", JSON.stringify(history));

}


function loadHistory(){

    let history = JSON.parse(localStorage.getItem("chatHistory")) || [];

    const historyBox = document.getElementById("history-box");

    if(!historyBox) return;

    historyBox.innerHTML = "";

    history.forEach(item => {

        const div = document.createElement("div");

        div.innerText = item;

        historyBox.appendChild(div);

    });

}


// ======================================
// VOICE INPUT
// ======================================

function startVoice(){

    const recognition = new webkitSpeechRecognition();

    recognition.lang = "en-US";

    recognition.start();

    recognition.onresult = function(event){

        const speech = event.results[0][0].transcript;

        userInput.value = speech;

    };

}


// ======================================
// CASE ANALYSIS
// ======================================

async function analyzeCase(){

    const caseText = document.getElementById("case-input").value;

    const resultBox = document.getElementById("case-result");

    if(!caseText) return;

    const response = await fetch(`${API_URL}/analyze_case`,{

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body:JSON.stringify({
            case:caseText
        })

    });

    const data = await response.json();

    let output = "<h3>Relevant Laws</h3>";

    data.relevant_laws.forEach(law=>{

        output += `
        <b>Section ${law.section_number}</b><br>
        ${law.section_title}<br><br>
        `;

    });

    resultBox.innerHTML = output;

}


// ======================================
// FIR GENERATOR
// ======================================

async function generateFIR(){

    const name = document.getElementById("fir-name").value;
    const address = document.getElementById("fir-address").value;
    const incident = document.getElementById("fir-incident").value;

    const response = await fetch(`${API_URL}/generate_fir`,{

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body:JSON.stringify({
            name:name,
            address:address,
            incident:incident
        })

    });

    const data = await response.json();

    document.getElementById("fir-output").innerText = data.fir;

}


// ======================================
// DOWNLOAD FIR PDF
// ======================================

async function downloadFIR(){

    const text = document.getElementById("fir-output").innerText;

    const response = await fetch(`${API_URL}/download_fir`,{

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body:JSON.stringify({
            text:text
        })

    });

    const blob = await response.blob();

    const link = document.createElement("a");

    link.href = window.URL.createObjectURL(blob);

    link.download = "fir.pdf";

    link.click();

}


// ======================================
// JUDGMENT SUMMARIZER
// ======================================

async function summarizeJudgment(){

    const text = document.getElementById("judgment-text").value;

    const response = await fetch(`${API_URL}/summarize`,{

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body:JSON.stringify({
            text:text
        })

    });

    const data = await response.json();

    document.getElementById("summary-result").innerText = data.summary;

}


// ======================================
// LEGAL SECTION EXPLORER
// ======================================

async function loadSections(){

    const response = await fetch(`${API_URL}/sections`);

    const data = await response.json();

    const sectionBox = document.getElementById("sections-box");

    sectionBox.innerHTML = "";

    data.sections.forEach(sec=>{

        const div = document.createElement("div");

        div.className="law-card";

        div.innerHTML=`
        <b>Section ${sec.section_number}</b><br>
        ${sec.section_title}
        `;

        sectionBox.appendChild(div);

    });

}


// ======================================
// INIT
// ======================================

window.onload = function(){

    loadHistory();

};