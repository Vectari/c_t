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

  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((stream) => {
        stream.getTracks().forEach((track) => track.stop());

        return navigator.mediaDevices.enumerateDevices();
      })
      .then((devices) => {
        const videoDevices = devices.filter(
          (device) => device.kind === "videoinput",
        );

        console.log("Devices:", videoDevices);

        setDevices(videoDevices);
        if (videoDevices.length > 0) {
          setSelectedDevice(videoDevices[0].deviceId);
        }
      })
      .catch((err) => {
        console.error("Permission error:", err);
      });
  }, []);

  // Pobranie listy urządzeń
  useEffect(() => {
    navigator.mediaDevices.enumerateDevices().then((devices) => {
      const videoDevices = devices.filter(
        (device) => device.kind === "videoinput",
      );
      setDevices(videoDevices);
      if (videoDevices.length > 0) {
        setSelectedDevice(videoDevices[0].deviceId);
      }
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
          audio: true,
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
  }, [selectedDevice]);

  const startRecording = () => {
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
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Test kamerki 🎥</h2>

      <div>
        <label>Wybierz kamerę: </label>
        <select
          value={selectedDevice}
          onChange={(e) => setSelectedDevice(e.target.value)}
        >
          {devices.map((device) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || "Kamera"}
            </option>
          ))}
        </select>
      </div>

      <div style={{ marginTop: "20px" }}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{ width: "400px", border: "1px solid black" }}
        />
      </div>

      <div style={{ marginTop: "20px" }}>
        {!recording ? (
          <button onClick={startRecording}>Start nagrywania</button>
        ) : (
          <button onClick={stopRecording}>Stop</button>
        )}
      </div>

      {videoUrl && (
        <div style={{ marginTop: "20px" }}>
          <h3>Nagrany film:</h3>
          <video controls src={videoUrl} style={{ width: "400px" }} />
        </div>
      )}
    </div>
  );
}
