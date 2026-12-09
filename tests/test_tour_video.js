/* Checks the guided-tour video is played from the app's own files (so it works on networks that block YouTube).
   Run: node tests/test_tour_video.js */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
// The tour uses a <video> tag pointing at a file inside the app, not a YouTube player.
const src = html.match(/<source src="([^"]+)" type="video\/mp4">/);
assert.ok(src, "index.html should contain a <video> with an MP4 source");
assert.ok(!/^https?:/.test(src[1]), "the tour video should be a local file, not an external link");
assert.ok(fs.existsSync(path.join(root, src[1])), "the tour video file should exist: " + src[1]);
const poster = html.match(/poster="([^"]+)"/);
assert.ok(poster && fs.existsSync(path.join(root, poster[1])), "the poster image should exist");
// The YouTube link remains as a second option.
assert.ok(html.includes("https://youtu.be/3VKdqp5x8Rs"), "keep the YouTube link as a fallback");
console.log("tour video tests passed");
