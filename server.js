const express = require('express');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const validUrl = require('valid-url');

const app = express();
app.use(express.urlencoded({ extended: true }));

// Serve static frontend (artistic UI)
app.use(express.static(path.join(__dirname, 'public')));

// POST /download - handle YouTube WAV download
app.post('/download', (req, res) => {
  const url = req.body.url;

  // Validate URL
  if (!url || !validUrl.isUri(url) || (!url.includes("youtube.com") && !url.includes("youtu.be"))) {
    return res.send("Invalid URL. Only YouTube links are allowed.");
  }

  // Generate unique temporary filename
  const uniqueId = crypto.randomBytes(6).toString("hex");
  const tempFile = path.join(__dirname, `${uniqueId}.%(ext)s`);

  // yt-dlp command
  const command = `yt-dlp -f bestaudio -x --audio-format wav --audio-quality 0 -o "${tempFile}" "${url}"`;

  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error(error);
      return res.send("Error downloading audio.");
    }

    // Find the downloaded WAV file
    const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.wav'));
    if (files.length === 0) return res.send("Download failed.");

    const downloadedFile = files[0];

    // Send file to browser and delete after sending
    res.download(path.join(__dirname, downloadedFile), downloadedFile, (err) => {
      if (err) console.error(err);
      try { fs.unlinkSync(path.join(__dirname, downloadedFile)); } catch(e){ console.error(e); }
    });
  });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
