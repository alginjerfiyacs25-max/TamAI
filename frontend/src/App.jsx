import React, { useEffect, useRef, useState } from "react";
import {
  AudioLines, BookOpen, Check, ChevronDown, CircleHelp, Clock3, Copy,
  FileText, Headphones, Languages, LayoutDashboard, LoaderCircle, Mic,
  MicOff, Plus, Save, Search, Settings2, Sparkles, Trash2, Upload,
  Volume2, WandSparkles, X
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const templates = {
  "Free writing": "",
  "Formal letter": "அனுப்புநர்:\nபெறுநர்:\n\nபொருள்:\n\nமதிப்பிற்குரிய ஐயா / அம்மா,\n\n",
  "Meeting notes": "கூட்டக் குறிப்புகள்\nதேதி:\nதலைப்பு:\n\nமுக்கிய குறிப்புகள்:\n1.\n2.\n3.\n\nசெயல் திட்டம்:\n",
  "Essay": "தலைப்பு:\n\nஅறிமுகம்:\n\nகருத்துகள்:\n\nமுடிவுரை:\n",
  "Leave letter": "அனுப்புநர்:\nபெறுநர்:\n\nபொருள்: விடுப்பு கோருதல்\n\nமதிப்பிற்குரிய ஐயா / அம்மா,\n\n"
};

export default function App() {
  const [page, setPage] = useState("studio");
  const [text, setText] = useState("");
  const [original, setOriginal] = useState("");
  const [language, setLanguage] = useState("ta-IN");
  const [template, setTemplate] = useState("Free writing");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [vocabulary, setVocabulary] = useState([]);
  const [history, setHistory] = useState([]);
  const [wordForm, setWordForm] = useState({ spoken_form: "", canonical_form: "", category: "place", region: "" });
  const [apiOnline, setApiOnline] = useState(false);
  const recognitionRef = useRef(null);

  async function request(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.detail || `Request failed (${response.status})`);
    }
    return response.json();
  }

  async function loadData() {
    try {
      const [words, records] = await Promise.all([
        request("/api/vocabulary"), request("/api/transcriptions")
      ]);
      setVocabulary(words);
      setHistory(records);
      setApiOnline(true);
    } catch {
      setApiOnline(false);
      setMessage("Backend is offline. Start the FastAPI server to use saving and vocabulary features.");
    }
  }

  useEffect(() => { loadData(); }, []);

  
function startListening() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    setMessage("Speech recognition is not available. Try Chrome or Edge.");
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = true;

  let lastFinalIndex = 0;

  recognition.onresult = (event) => {
    let finalText = "";
    let interimText = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;

      if (event.results[i].isFinal && i >= lastFinalIndex) {
        finalText += transcript + " ";
        lastFinalIndex = i + 1;
      } else if (!event.results[i].isFinal) {
        interimText += transcript;
      }
    }

    if (finalText.trim()) {
      const cleanText = finalText.trim();

      setText(current =>
        (current ? `${current.trim()} ${cleanText}` : cleanText)
      );

      setOriginal(current =>
        (current ? `${current.trim()} ${cleanText}` : cleanText)
      );
    }

    if (interimText) {
      setMessage(`Listening: ${interimText}`);
    }
  };

  recognition.onerror = (event) => {
    setMessage(`Microphone recognition: ${event.error}`);
    setListening(false);
  };

  recognition.onend = () => {
    setListening(false);
  };

  recognitionRef.current = recognition;

  try {
    recognition.start();
    setListening(true);
    setMessage("Listening… Speak clearly in your selected language.");
  } catch {
    setMessage("Could not start microphone. Try again.");
    setListening(false);
  }
}

  

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
    setMessage("Recording stopped.");
  }

  async function correctText() {
    if (!text.trim()) return setMessage("Enter or record some text first.");
    setBusy(true);
    try {
      const result = await request("/api/correct", {
        method: "POST", body: JSON.stringify({ text })
      });
      setOriginal(result.original_text);
      setText(result.corrected_text);
      setMessage(result.applied_corrections.length
        ? `Applied ${result.applied_corrections.length} verified vocabulary correction(s).`
        : "Checked against the approved vocabulary. No matching corrections were needed.");
    } catch (error) {
      setMessage(error.message);
    } finally { setBusy(false); }
  }

  async function saveText() {
    if (!text.trim()) return setMessage("There is no text to save.");
    try {
      await request("/api/transcriptions", {
        method: "POST",
        body: JSON.stringify({ language, original_text: original || text, corrected_text: text })
      });
      await loadData();
      setMessage("Transcription saved to your history.");
    } catch (error) { setMessage(error.message); }
  }

  async function addWord(event) {
    event.preventDefault();
    try {
      await request("/api/vocabulary", { method: "POST", body: JSON.stringify({ ...wordForm, approved: true }) });
      setWordForm({ spoken_form: "", canonical_form: "", category: "place", region: "" });
      await loadData();
      setMessage("Verified vocabulary entry added.");
    } catch (error) { setMessage(error.message); }
  }

  async function deleteWord(id) {
    try { await request(`/api/vocabulary/${id}`, { method: "DELETE" }); await loadData(); }
    catch (error) { setMessage(error.message); }
  }

  function useTemplate(value) {
    setTemplate(value);
    if (value !== "Free writing") setText(templates[value]);
    else setText("");
    setOriginal("");
  }

  function downloadText() {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "mozhiai-tamil-notes.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function copyText() {
    try { await navigator.clipboard.writeText(text); setMessage("Text copied."); }
    catch { setMessage("Clipboard permission unavailable. Select and copy the text manually."); }
  }

  const navItems = [
    { id: "studio", label: "Voice Studio", icon: AudioLines },
    { id: "vocabulary", label: "Vocabulary Lab", icon: BookOpen },
    { id: "history", label: "My History", icon: Clock3 }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Languages size={22}/></div>
          <div><strong>MozhiAI</strong><span>TAMIL LANGUAGE STUDIO</span></div>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => setPage(id)}>
              <Icon size={18}/><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="status-card">
            <span className={`status-dot ${apiOnline ? "online" : ""}`}></span>
            <div><b>{apiOnline ? "Backend connected" : "Backend offline"}</b><small>{apiOnline ? "API is responding" : "Start the FastAPI server"}</small></div>
          </div>
          <div className="sidebar-foot"><span>MOZHIAI</span><span>v0.1.0 · MVP</span></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> {navItems.find(n => n.id === page)?.label}</div>
          <div className="top-actions"><span className="beta-pill">BETA</span><div className="avatar">M</div></div>
        </header>

        {page === "studio" && <section className="content">
          <div className="page-heading">
            <div><div className="eyebrow"><Sparkles size={14}/> TAMIL-FIRST AI WRITING</div><h1>Your voice. <em>Your language.</em></h1>
              <p>Speak naturally in Tamil. Turn your words into editable text and refine them with your verified vocabulary.</p></div>
            <div className="heading-icon"><AudioLines size={28}/></div>
          </div>

          <div className="studio-grid">
            <section className="panel voice-panel">
              <div className="panel-head"><div><span className="step-label">01 / INPUT</span><h2>Voice Studio</h2></div><span className="live-tag"><span/> LIVE INPUT</span></div>
              <div className="language-row">
                <label htmlFor="language">SPEECH LANGUAGE</label>
                <div className="select-wrap"><Languages size={16}/><select id="language" value={language} onChange={e => setLanguage(e.target.value)}><option value="ta-IN">Tamil · India</option><option value="en-IN">English · India</option></select><ChevronDown size={15}/></div>
              </div>
              <div className={`mic-stage ${listening ? "recording" : ""}`}>
                <div className="sound-rings"><div className="mic-circle"><Mic size={30}/></div></div>
                <div className="mic-title">{listening ? "Listening to your voice" : "Ready when you are"}</div>
                <div className="mic-sub">{listening ? "Speak clearly. Your words will appear in the editor." : "Tap the microphone to begin speaking"}</div>
                <div className="waveform">{Array.from({length: 31}, (_, i) => <i key={i} style={{height: `${10 + ((i * 17) % 31)}px`}}/>)}</div>
                <button className={`record-btn ${listening ? "stop" : ""}`} onClick={listening ? stopListening : startListening}>
                  {listening ? <MicOff size={17}/> : <Mic size={17}/>} {listening ? "Stop listening" : "Start listening"}
                </button>
                <small className="privacy-note"><Settings2 size={12}/> Browser microphone permission is required</small>
              </div>
              <div className="input-tip"><CircleHelp size={15}/> Speech recognition depends on browser support and internet availability.</div>
            </section>

            <section className="panel editor-panel">
              <div className="panel-head"><div><span className="step-label">02 / EDIT & REFINE</span><h2>Tamil Text Editor</h2></div><span className="word-count">{text.trim() ? text.trim().split(/\s+/).length : 0} WORDS</span></div>
              <div className="editor-toolbar">
                <div className="select-wrap template-select"><FileText size={15}/><select value={template} onChange={e => useTemplate(e.target.value)}>{Object.keys(templates).map(t => <option key={t}>{t}</option>)}</select><ChevronDown size={14}/></div>
                <span className="toolbar-hint">Choose a writing format</span>
              </div>
              <textarea className="text-editor" value={text} onChange={e => setText(e.target.value)} placeholder="இங்கே தமிழில் எழுதுங்கள் அல்லது Voice Studio-வில் பேசத் தொடங்குங்கள்..."/>
              <div className="editor-bottom"><span>{text.length} characters</span><div className="editor-actions">
                <button className="icon-btn" title="Copy text" onClick={copyText}><Copy size={16}/></button>
                <button className="icon-btn" title="Download text" onClick={downloadText}><Upload size={16}/></button>
                <button className="save-btn" onClick={saveText}><Save size={15}/> Save</button>
              </div></div>
              <div className="refine-row">
                <div><div className="refine-title"><WandSparkles size={16}/> Tamil vocabulary check</div><small>Match your text against approved vocabulary entries.</small></div>
                <button className="primary-btn" onClick={correctText} disabled={busy}>{busy ? <LoaderCircle className="spin" size={16}/> : <Sparkles size={16}/>} Correct with MozhiAI</button>
              </div>
              {message && <div className="message"><span>{message}</span><button onClick={() => setMessage("")}><X size={14}/></button></div>}
            </section>
          </div>

          <div className="feature-strip">
            <div><div className="feature-icon"><BookOpen size={18}/></div><div><b>Regional vocabulary</b><small>Use words you verify and add</small></div></div>
            <div><div className="feature-icon"><WandSparkles size={18}/></div><div><b>Editable output</b><small>You stay in control of every correction</small></div></div>
            <div><div className="feature-icon"><FileText size={18}/></div><div><b>Document formats</b><small>Letters, essays and meeting notes</small></div></div>
          </div>
        </section>}

        {page === "vocabulary" && <section className="content">
          <div className="page-heading compact"><div><div className="eyebrow"><BookOpen size={14}/> CUSTOM LANGUAGE DATA</div><h1>Vocabulary <em>Lab.</em></h1><p>Build a verified collection of Tamil words, local names and preferred spellings.</p></div></div>
          <div className="vocab-layout">
            <section className="panel add-panel"><div className="panel-head"><div><span className="step-label">ADD ENTRY</span><h2>New vocabulary</h2></div><div className="feature-icon"><Plus size={18}/></div></div>
              <form onSubmit={addWord} className="vocab-form">
                <label>Recognized / spoken form<input required value={wordForm.spoken_form} onChange={e => setWordForm({...wordForm, spoken_form:e.target.value})} placeholder="Example: local pronunciation"/></label>
                <label>Preferred Tamil spelling<input required value={wordForm.canonical_form} onChange={e => setWordForm({...wordForm, canonical_form:e.target.value})} placeholder="சரியான தமிழ் எழுத்து"/></label>
                <div className="form-two"><label>Category<select value={wordForm.category} onChange={e => setWordForm({...wordForm, category:e.target.value})}><option value="place">Place name</option><option value="person">Person name</option><option value="regional">Regional word</option><option value="general">General</option></select></label>
                <label>Region<input value={wordForm.region} onChange={e => setWordForm({...wordForm, region:e.target.value})} placeholder="e.g. Kanyakumari"/></label></div>
                <button className="primary-btn full" type="submit"><Plus size={16}/> Add verified word</button>
              </form>
              <p className="form-note">Only add spellings you have checked with a reliable source or knowledgeable speaker. Entries are marked approved in this personal MVP.</p>
            </section>
            <section className="panel vocab-list-panel"><div className="panel-head"><div><span className="step-label">YOUR DATASET</span><h2>Saved vocabulary <span className="count-bubble">{vocabulary.length}</span></h2></div></div>
              {vocabulary.length ? <div className="vocab-list">{vocabulary.map(word => <div className="vocab-item" key={word.id}><div className="word-symbol"><Languages size={17}/></div><div className="word-info"><b>{word.canonical_form}</b><small>Match: {word.spoken_form} · {word.category}{word.region ? ` · ${word.region}` : ""}</small></div><span className="approved"><Check size={12}/> Verified</span><button className="icon-btn delete" title="Delete" onClick={() => deleteWord(word.id)}><Trash2 size={15}/></button></div>)}</div> : <div className="empty-state"><BookOpen size={25}/><b>No vocabulary yet</b><span>Add your first verified Tamil word.</span></div>}
            </section>
          </div>
        </section>}

        {page === "history" && <section className="content">
          <div className="page-heading compact"><div><div className="eyebrow"><Clock3 size={14}/> YOUR WORKSPACE</div><h1>My <em>History.</em></h1><p>Your recent saved transcriptions.</p></div></div>
          <section className="panel history-panel"><div className="panel-head"><div><span className="step-label">SAVED RECORDS</span><h2>Recent transcriptions</h2></div><button className="icon-btn" onClick={loadData}><Clock3 size={16}/></button></div>
            {history.length ? history.map(item => <div className="history-item" key={item.id}><div className="history-icon"><FileText size={18}/></div><div className="history-text"><b>{item.corrected_text.slice(0,90)}</b><small>{item.language} · {item.created_at ? new Date(item.created_at).toLocaleString() : "Saved"}</small></div><button className="text-btn" onClick={() => {setText(item.corrected_text);setOriginal(item.original_text);setPage("studio");}}>Open</button></div>) : <div className="empty-state"><Clock3 size={25}/><b>No saved transcriptions</b><span>Save a transcription from Voice Studio to see it here.</span></div>}
          </section>
        </section>}

        <footer className="footer"><span>© 2026 MozhiAI · Built for Tamil language technology</span><span>Made with care for Tamil</span></footer>
      </main>
    </div>
  );
}
