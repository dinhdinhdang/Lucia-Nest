"use strict";
/* ---------- khởi động ---------- */
setCoat();
if (SR) setupDict(browserDict());
if (navigator.mediaDevices?.getUserMedia && window.MediaRecorder) document.body.classList.add("has-rec");
render();
