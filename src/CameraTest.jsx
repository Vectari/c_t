import React, { useEffect, useRef, useState } from "react";

const MAX_DURATION = 30000; // 30 sekund

export default function CameraTest() {
  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState("");
  const streamRef = useRef(null);
  const [recording, setRecording] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedAudio, setSelectedAudio] = useState("");
  const [time, setTime] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((stream) => {
        stream.getTracks().forEach((track) => track.stop());

        return navigator.mediaDevices.enumerateDevices();
      })
      .then((devices) => {
        const videoDevices = devices.filter((d) => d.kind === "videoinput");
        const audioDevices = devices.filter((d) => d.kind === "audioinput");

        setDevices(videoDevices);
        setAudioDevices(audioDevices);

        if (videoDevices[0]) setSelectedDevice(videoDevices[0].deviceId);
        if (audioDevices[0]) setSelectedAudio(audioDevices[0].deviceId);
      })
      .catch((err) => {
        console.error("Permission error:", err);
      });
  }, []);

  // Uruchomienie streamu
  useEffect(() => {
    if (!selectedDevice) return;

    const startStream = async () => {
      // zatrzymaj poprzedni stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      try {
        const newStream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: selectedDevice } },
          audio: selectedAudio ? { deviceId: { exact: selectedAudio } } : true,
        });

        streamRef.current = newStream;

        if (videoRef.current) {
          videoRef.current.srcObject = newStream;
          await videoRef.current.play();
        }

        console.log("Stream started");
      } catch (err) {
        console.error("Camera error:", err);
      }
    };

    startStream();

    return () => {
      // cleanup przy zmianie urządzenia
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [selectedDevice, selectedAudio]);

  const startRecording = () => {
    setTime(0);

    timerRef.current = setInterval(() => {
      setTime((prev) => prev + 1);
    }, 1000);

    if (!streamRef) return;

    chunksRef.current = [];
    let options = {};

    if (MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")) {
      options = { mimeType: "video/webm;codecs=vp8,opus" };
    } else if (MediaRecorder.isTypeSupported("video/webm")) {
      options = { mimeType: "video/webm" };
    } else {
      console.warn("Brak wspieranego formatu!");
    }

    const mediaRecorder = new MediaRecorder(streamRef.current, options);

    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
    };

    mediaRecorder.start();
    setRecording(true);

    // Auto stop po 30 sekundach
    setTimeout(() => {
      stopRecording();
    }, MAX_DURATION);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }

    clearInterval(timerRef.current);
  };

  const formatTime = (s) => {
    const min = String(Math.floor(s / 60)).padStart(2, "0");
    const sec = String(s % 60).padStart(2, "0");
    return `${min}:${sec}`;
  };

  const closeRecorded = () => {
    setVideoUrl(false);
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h2 style={styles.title}>Camera Test</h2>

        <div style={styles.card}>
          <label style={styles.label}>Select camera</label>
          <select
            style={styles.select}
            value={selectedDevice}
            onChange={(e) => setSelectedDevice(e.target.value)}
          >
            {devices.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || "Camera"}
              </option>
            ))}
          </select>
          <label style={styles.label}>Select microphone</label>
          <select
            style={styles.select}
            value={selectedAudio}
            onChange={(e) => setSelectedAudio(e.target.value)}
          >
            {audioDevices.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || "Microphone"}
              </option>
            ))}
          </select>

          <div style={styles.videoWrapper}>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              style={styles.video}
            />
          </div>

          {recording && (
            <div style={styles.recordingInfo}>
              <span style={styles.dot} />
              <span>{formatTime(time)}</span>
            </div>
          )}

          <div style={styles.controls}>
            {!recording ? (
              <button style={styles.buttonPrimary} onClick={startRecording}>
                Start recording
              </button>
            ) : (
              <button style={styles.buttonDanger} onClick={stopRecording}>
                Stop
              </button>
            )}
          </div>
          <div>
            <p>
              Lorem ipsum, dolor sit amet consectetur adipisicing elit. Tempora
              maiores fugiat atque repudiandae voluptatum dicta nulla. Libero
              deserunt, corporis exercitationem explicabo distinctio quae!
              Aspernatur quis sed fuga itaque omnis ex.
            </p>
          </div>
        </div>

        {videoUrl && (
          <div style={styles.card}>
            <button style={styles.buttonClose} onClick={closeRecorded}>
              X
            </button>
            <h3 style={styles.subtitle}>Recorded video</h3>

            <div style={styles.videoWrapper}>
              <video controls src={videoUrl} style={styles.video} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#27292e",
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    fontFamily: "system-ui, sans-serif",
    color: "#e5e7eb",
  },
  container: {
    width: "100%",
    maxWidth: "800px",
    padding: "0 20px",
  },
  title: {
    fontSize: "26px",
    marginBottom: "20px",
    textAlign: "center",
  },
  subtitle: {
    marginBottom: "15px",
    textAlign: "center",
  },
  card: {
    background: "#2d333b",
    borderRadius: "16px",
    padding: "20px",
    marginBottom: "20px",
    boxShadow: "0 8px 25px rgba(0,0,0,0.4)",
  },
  label: {
    display: "block",
    marginBottom: "8px",
    fontSize: "14px",
    color: "#94a3b8",
  },
  select: {
    width: "100%",
    padding: "10px",
    borderRadius: "10px",
    border: "1px solid #334155",
    background: "#20273a",
    color: "#e5e7eb",
    marginBottom: "20px",
  },
  videoWrapper: {
    display: "flex",
    justifyContent: "center",
    marginBottom: "20px",
  },
  video: {
    width: "100%",
    maxWidth: "480px",
    borderRadius: "12px",
    background: "black",
  },
  controls: {
    display: "flex",
    justifyContent: "center",
  },
  buttonPrimary: {
    padding: "12px 20px",
    borderRadius: "12px",
    border: "none",
    background: "#22c55e",
    color: "#022c22",
    fontWeight: "600",
    cursor: "pointer",
  },
  buttonDanger: {
    padding: "12px 20px",
    borderRadius: "12px",
    border: "none",
    background: "#ef4444",
    color: "white",
    fontWeight: "600",
    cursor: "pointer",
  },
  buttonClose: {
    display: "block",
    marginLeft: "auto",
    padding: "12px 20px",
    borderRadius: "12px",
    border: "none",
    background: "#ef4444",
    color: "white",
    fontWeight: "600",
    cursor: "pointer",
  },
  recordingInfo: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
    marginBottom: "10px",
  },
  dot: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    background: "#ef4444",
    animation: "blink 1s infinite",
  },
};
