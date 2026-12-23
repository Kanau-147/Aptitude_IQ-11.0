# Local face-monitoring assets

The WASM runtime is copied from `@mediapipe/tasks-vision` version 1.4.0 (Google MediaPipe, Apache-2.0). The package LICENSE and NOTICE are included alongside this file.

The Face Landmarker model is the official MediaPipe face_landmarker float16 model, revision 1, downloaded from:
https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task

Model and task documentation:
https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker

Assets are served from this application; video frames do not leave the browser for inference. The face model is used for face-count and head-direction estimates, not identity recognition.
