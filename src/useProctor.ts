import { useCallback, useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

export function useProctor(onIncident: (type: string) => void, active: boolean) {
  const video = useRef<HTMLVideoElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const model = useRef<FaceLandmarker | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const callback = useRef(onIncident); callback.current = onIncident;
  const activeRef = useRef(active); activeRef.current = active;
  const [ready, setReady] = useState(false);
  const [calibrated, setCalibrated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [face, setFace] = useState('Camera not connected');
  const [level, setLevel] = useState(0);
  const [sensitivity, setSensitivity] = useState(0.12);
  const threshold = useRef(sensitivity); threshold.current = sensitivity;
  const calibration = useRef<{ yaw: number; pitch: number } | null>(null);
  const sample = useRef<{ yaw: number; pitch: number } | null>(null);
  const lastIncident = useRef(0);
  const starting = useRef(false);
  const generation = useRef(0);

  const stop = useCallback(() => {
    generation.current++;
    stream.current?.getTracks().forEach(t => { t.onended = null; t.stop(); });
    stream.current = null;
    model.current?.close(); model.current = null;
    void audio.current?.close().catch(() => {}); audio.current = null;
    analyser.current = null; calibration.current = null; sample.current = null;
    setReady(false); setCalibrated(false); setFace('Camera not connected'); setLevel(0);
  }, []);
  const incident = useCallback((type: string) => {
    const now = Date.now();
    if (!activeRef.current || now - lastIncident.current < 8000) return;
    lastIncident.current = now; callback.current(type);
  }, []);

  const connect = async () => {
    if (starting.current) return;
    starting.current = true; setBusy(true); setError(''); stop();
    const currentGeneration = generation.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires localhost or HTTPS.');
      const acquired = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: { echoCancellation: true, noiseSuppression: true } });
      if (generation.current !== currentGeneration) { acquired.getTracks().forEach(t => t.stop()); return; }
      stream.current = acquired;
      for (const track of stream.current.getTracks()) track.onended = () => { setReady(false); setCalibrated(false); setError('A camera or microphone was disconnected. Reconnect your devices.'); incident('device-lost'); };
      if (video.current) { video.current.srcObject = stream.current; await video.current.play(); }
      if (generation.current !== currentGeneration) return;
      audio.current = new AudioContext(); await audio.current.resume();
      if (generation.current !== currentGeneration) return;
      analyser.current = audio.current.createAnalyser(); analyser.current.fftSize = 1024;
      audio.current.createMediaStreamSource(stream.current).connect(analyser.current);
      const files = await FilesetResolver.forVisionTasks('/models/wasm');
      if (generation.current !== currentGeneration) return;
      const detector = await FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: '/models/face_landmarker.task', delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 2, outputFacialTransformationMatrixes: true });
      if (generation.current !== currentGeneration) { detector.close(); return; }
      model.current = detector;
      setReady(true); setFace('Position your face in the frame');
    } catch (e) { if (generation.current === currentGeneration) { stop(); setError(`${e instanceof Error ? e.message : 'Device check failed'}. Allow camera and microphone permissions, then try again.`); } }
    finally { starting.current = false; setBusy(false); }
  };

  const attachVideo = useCallback((element: HTMLVideoElement | null) => {
    video.current = element;
    if (element && stream.current) { element.srcObject = stream.current; void element.play().catch(() => {}); }
  }, []);
  const calibrate = () => {
    if (!sample.current || face !== 'Face detected') { setError('Look straight at the screen with one face visible, then calibrate.'); return false; }
    calibration.current = sample.current; setCalibrated(true); setError(''); lastIncident.current = Date.now(); return true;
  };

  useEffect(() => {
    if (!ready) return;
    let faceIssue = ''; let badFaceSince = 0; let loudSince = 0; let previousTime = -1;
    const timer = window.setInterval(() => {
      try {
        if (!video.current || video.current.readyState < 2 || !model.current) return;
        if (video.current.currentTime === previousTime) return;
        previousTime = video.current.currentTime;
        const now = Date.now();
        const result = model.current.detectForVideo(video.current, performance.now());
        const count = result.faceLandmarks.length;
        let issue = count === 0 ? 'no-face' : count > 1 ? 'multiple-faces' : '';
        const matrix = result.facialTransformationMatrixes?.[0]?.data;
        if (count === 1 && matrix) {
          const yaw = Math.atan2(matrix[8], matrix[10]);
          const pitch = Math.atan2(-matrix[9], Math.hypot(matrix[8], matrix[10]));
          sample.current = { yaw, pitch };
          const base = calibration.current;
          if (activeRef.current && base && (Math.abs(yaw - base.yaw) > 0.5 || Math.abs(pitch - base.pitch) > 0.45)) issue = 'look-away';
        } else sample.current = null;
        setFace(issue === 'no-face' ? 'Face not visible' : issue === 'multiple-faces' ? 'Multiple faces detected' : issue ? 'Look toward the screen' : 'Face detected');
        const warningDelay = issue === 'look-away' ? 1000 : 3500;
        if (activeRef.current && issue) {
          if (issue !== faceIssue) { faceIssue = issue; badFaceSince = now; }
          if (now - badFaceSince >= warningDelay) { incident(issue); badFaceSince = now; }
        } else faceIssue = '';
        if (analyser.current) {
          const data = new Float32Array(analyser.current.fftSize); analyser.current.getFloatTimeDomainData(data);
          const rms = Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
          setLevel(Math.min(100, rms * 400));
          if (activeRef.current && rms > threshold.current) { if (!loudSince) loudSince = now; if (now - loudSince > 2500) { incident('noise'); loudSince = now; } } else loudSince = 0;
        }
      } catch { setError('Monitoring paused due to a device error. Reconnect your devices.'); setReady(false); incident('device-lost'); }
    }, 250);
    return () => clearInterval(timer);
  }, [ready, incident]);

  useEffect(() => {
    if (!active) return;
    const hidden = () => { if (document.hidden) incident('tab-switch'); };
    const blur = () => incident('tab-switch');
    const fullscreen = () => { if (!document.fullscreenElement) incident('fullscreen-exit'); };
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    document.addEventListener('visibilitychange', hidden); window.addEventListener('blur', blur);
    document.addEventListener('fullscreenchange', fullscreen); window.addEventListener('beforeunload', unload);
    return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('blur', blur); document.removeEventListener('fullscreenchange', fullscreen); window.removeEventListener('beforeunload', unload); };
  }, [active, incident]);
  useEffect(() => stop, [stop]);
  const getStream = useCallback(() => stream.current, []);
  return { getStream, ready, calibrated, busy, error, face, level, sensitivity, setSensitivity, attachVideo, connect, calibrate, stop };
}
