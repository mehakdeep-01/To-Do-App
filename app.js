import { useState, useEffect, useRef } from "react";
import "./App.css";

function App() {
  const [task, setTask] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [alarmRinging, setAlarmRinging] = useState(null);
  const audioRef = useRef(null);

  // Load saved tasks
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem("tasks");
    return saved ? JSON.parse(saved) : [];
  });

  const [, setTick] = useState(0);

  // refresh every second (for countdown)
  useEffect(() => {
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Check for alarm times
  useEffect(() => {
    tasks.forEach((t, index) => {
      if (t.dueTime && !t.done) {
        const now = new Date();
        const [h, m] = t.dueTime.split(":");
        const target = new Date();
        target.setHours(h, m, 0, 0);

        const diff = target - now;

        // Trigger alarm when time matches (within 1 second)
        if (diff <= 0 && diff > -1000 && alarmRinging !== index) {
          setAlarmRinging(index);
          playAlarm();
        }
      }
    });
  }, [tasks, alarmRinging]);

  const playAlarm = () => {
    // Create beeping sound using Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = "sine";

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  };

  // save to localStorage
  useEffect(() => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }, [tasks]);

  // Get day name
  const getDayName = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { weekday: "short" });
  };

  const isValidTime24 = (value) => /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);

  const normalizeDueTimeInput = (value) => {
    let cleaned = value.replace(/[^\d:]/g, "");
    const parts = cleaned.split(":").filter(Boolean);

    if (parts.length > 2) {
      cleaned = `${parts[0].slice(0, 2)}:${parts[1].slice(0, 2)}`;
    }

    if (!cleaned.includes(":") && cleaned.length > 2) {
      cleaned = `${cleaned.slice(0, 2)}:${cleaned.slice(2)}`;
    }

    if (cleaned.length > 5) {
      cleaned = cleaned.slice(0, 5);
    }

    return cleaned;
  };

  // Ensure displayed time uses 24-hour HH:mm format
  const formatTime24 = (time) => {
    if (!time) return "";
    const [hours, minutes] = time.split(":");
    return `${hours.padStart(2, "0")}:${minutes?.padStart(2, "0") || "00"}`;
  };

  // countdown logic
  const getTimeLeft = (time24, date) => {
    if (!time24) return "";

    const now = new Date();
    const [h, m] = time24.split(":");

    const target = new Date();
    if (date) {
      const [year, month, day] = date.split("-");
      target.setFullYear(year, month - 1, day);
    }
    target.setHours(h, m, 0, 0);

    const diff = target - now;

    if (diff <= 0) return "OVERDUE";

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    return `${hours}h ${minutes}m ${seconds}s left`;
  };

  const addTask = () => {
    if (!task.trim()) return;

    const newTask = {
      text: task,
      done: false,
      dueTime: isValidTime24(dueTime) ? dueTime : "",
      dueDate,
      createdAt: Date.now(),
    };

    setTasks([...tasks, newTask]);
    setTask("");
    setDueTime("");
    setDueDate("");
  };

  const deleteTask = (index) => {
    setTasks(tasks.filter((_, i) => i !== index));
  };

  const toggleDone = (index) => {
    setTasks(
      tasks.map((t, i) =>
        i === index ? { ...t, done: !t.done } : t
      )
    );
  };

  // sort by nearest deadline
  const sortedTasks = [...tasks].sort((a, b) => {
    if (!a.dueTime) return 1;
    if (!b.dueTime) return -1;
    return a.dueTime.localeCompare(b.dueTime);
  });

  return (
    <div className="container">
      <div className="header">
        <h1>My To-Do App</h1>
        <p>Production Level Task Manager</p>
      </div>

      <div className="input-box">
        <input
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="Enter task..."
        />

        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />

        <input
          type="text"
          placeholder="HH:MM"
          inputMode="numeric"
          value={dueTime}
          onChange={(e) => setDueTime(normalizeDueTimeInput(e.target.value))}
        />

        <button onClick={addTask}>Add</button>
      </div>

      <ul>
        {sortedTasks.map((t, index) => (
          <li key={index} className={t.done ? "done" : ""}>
            <div className="task-content">
              <span className="task-text" onClick={() => toggleDone(index)}>
                {t.text}
              </span>
              {t.dueTime && (
                <div className="time-info">
                  {t.dueDate && (
                    <span className="set-date">
                      📅 {t.dueDate} ({getDayName(t.dueDate)})
                    </span>
                  )}
                  <span className="set-time">🕐 {formatTime24(t.dueTime)}</span>
                  <span className="countdown">
                    {getTimeLeft(t.dueTime, t.dueDate)}
                  </span>
                </div>
              )}
            </div>

            <button onClick={() => deleteTask(index)}>X</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
