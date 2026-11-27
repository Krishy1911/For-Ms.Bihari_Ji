
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  getDatabase,
  ref,
  onValue,
  push,
  set,
  remove
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";

// 1. FIREBASE CONNECTION
const firebaseConfig = {
  apiKey: "AIzaSyCwfJUl9b-6ez54lgLI9PMKuSMUdOOTzqo",
  authDomain: "ms-bihari-ji-music.firebaseapp.com",
  databaseURL: "https://ms-bihari-ji-music-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ms-bihari-ji-music",
  storageBucket: "ms-bihari-ji-music.firebasestorage.app",
  messagingSenderId: "897692757003",
  appId: "1:897692757003:web:41fbf434d0dfb27a55eb0e"
};

// IMPORTANT: Replace this with YOUR Firebase User UID.
const OWNER_UID = "JqCbb6SM8wgdVEXyZCiIzGMCSOj1";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

// 2. YOUR SIX ORIGINAL SONGS
const initialSongs = {
  song1: {
    title: "Bairan",
    artist: "Banjaare",
    videoId: "oafxkMv4xnc",
    start: 94,
    end: 109
  },
  song2: {
    title: "Tainu Sang Rakhna",
    artist: "Arijit Singh",
    videoId: "nzelzk2sVH8",
    start: 0,
    end: 250
  },
  song3: {
    title: "Varoon",
    artist: "Anand Bhaskar, Romy, Ginny Diwan",
    videoId: "3hq_DhGOzik",
    start: 299,
    end: 320
  },
  song4: {
    title: "Qayde se",
    artist: "Arijit Singh",
    videoId: "QRwLbf3PwO8",
    start: 70,
    end: 80
  },
  song5: {
    title: "Maskara",
    artist: "A. R. Rahman",
    videoId: "DgKHBJWYpFs",
    start: 155,
    end: 172
  },
  song6: {
    title: "Kaun disa mein",
    artist: "Ravindra Jain",
    videoId: "D61BvxAOxm0",
    start: 131,
    end: 147
  }
};

// 3. PAGE ELEMENTS
const loginScreen = document.getElementById("login-screen");
const musicScreen = document.getElementById("music-screen");
const loginMessage = document.getElementById("login-message");
const songList = document.getElementById("song-list");
const addSection = document.getElementById("add-song-section");
const addMessage = document.getElementById("add-message");

let isOwner = false;
let songs = {};
let player = null;
let playerReady = false;
let currentSong = null;
let playingSongId = null;
let playCheck = null;
let pendingSong = null;

// 4. YOUTUBE PLAYER
function loadYouTubeAPI() {
  if (window.YT && window.YT.Player) {
    createPlayer();
    return;
  }

  window.onYouTubeIframeAPIReady = createPlayer;

  if (!document.getElementById("youtube-api")) {
    const tag = document.createElement("script");
    tag.id = "youtube-api";
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  }
}

function createPlayer() {
  if (player || !document.getElementById("youtube-player")) return;

  player = new YT.Player("youtube-player", {
    height: "220",
    width: "100%",
    videoId: "",
    playerVars: {
      playsinline: 1,
      rel: 0
    },
    events: {
      onReady: () => {
        playerReady = true;

        if (pendingSong) {
          playSong(pendingSong.id, pendingSong.song);
          pendingSong = null;
        }
      }
    }
  });
}

function playSong(id, song) {
  if (!playerReady) {
    pendingSong = { id, song };
    return;
  }

  currentSong = song;
  playingSongId = id;

  document.getElementById("player-section").hidden = false;
  document.getElementById("now-playing").textContent =
    "Now playing: " + song.title;

  player.loadVideoById({
    videoId: song.videoId,
    startSeconds: song.start
  });

  clearInterval(playCheck);

  playCheck = setInterval(() => {
    if (
      playingSongId === id &&
      player &&
      player.getPlayerState() === YT.PlayerState.PLAYING &&
      player.getCurrentTime() >= song.end
    ) {
      player.pauseVideo();
      playingSongId = null;
      clearInterval(playCheck);
      renderSongs();
    }
  }, 250);

  renderSongs();
}

function pauseSong() {
  if (player && playerReady) {
    player.pauseVideo();
  }

  playingSongId = null;
  clearInterval(playCheck);
  renderSongs();
}

// 5. DISPLAY SONGS
function renderSongs() {
  songList.innerHTML = "";

  Object.entries(songs).forEach(([id, song]) => {
    const item = document.createElement("div");
    item.className = "song";

    const details = document.createElement("div");
    details.className = "song-details";

    const title = document.createElement("div");
    title.className = "song-title";
    title.textContent = song.title;

    const artist = document.createElement("div");
    artist.className = "song-artist";
    artist.textContent = song.artist;

    details.append(title, artist);

    const playButton = document.createElement("button");
    playButton.textContent =
      playingSongId === id ? "Pause" : "Play";

    playButton.addEventListener("click", () => {
      if (playingSongId === id) {
        pauseSong();
      } else {
        if (player && playerReady) player.pauseVideo();
        playSong(id, song);
      }
    });

    item.append(details, playButton);

    if (isOwner) {
      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", async () => {
        if (confirm("Delete this song?")) {
          if (playingSongId === id) pauseSong();

          await remove(ref(db, "songs/" + id));
        }
      });

      item.append(deleteButton);
    }

    songList.appendChild(item);
  });
}

// 6. ADD A SONG
function getVideoId(url) {
  try {
    const parsed = new URL(url);

    if (parsed.hostname === "youtu.be") {
      return parsed.pathname.slice(1);
    }

    if (
      parsed.hostname.includes("youtube.com") ||
      parsed.hostname.includes("youtube-nocookie.com")
    ) {
      return parsed.searchParams.get("v") ||
        parsed.pathname.split("/").pop();
    }
  } catch (error) {
    return "";
  }

  return "";
}

function timeToSeconds(value) {
  const parts = value.trim().split(":").map(Number);

  if (
    parts.length < 2 ||
    parts.length > 3 ||
    parts.some(part => !Number.isInteger(part) || part < 0)
  ) {
    return NaN;
  }

  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }

  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

document.getElementById("add-song-button").addEventListener("click", async () => {
  const title = document.getElementById("song-title").value.trim();
  const artist = document.getElementById("song-artist").value.trim();
  const url = document.getElementById("song-url").value.trim();
  const start = timeToSeconds(
    document.getElementById("song-start").value
  );
  const end = timeToSeconds(
    document.getElementById("song-end").value
  );

  const videoId = getVideoId(url);

  if (!title || !artist || !videoId ||
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end <= start) {
    addMessage.textContent =
      "Please check all details and timestamps.";
    return;
  }

  try {
    await set(push(ref(db, "songs")), {
      title,
      artist,
      videoId,
      start,
      end
    });

    addMessage.textContent = "Song added successfully!";

    ["song-title", "song-artist", "song-url",
     "song-start", "song-end"].forEach(id => {
      document.getElementById(id).value = "";
    });
  } catch (error) {
    addMessage.textContent = "Could not add song. Please try again.";
  }
});

// 7. LOGIN
document.getElementById("login-button").addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    loginMessage.textContent = "Signing in...";

    await signInWithEmailAndPassword(auth, email, password);
    loginMessage.textContent = "";
  } catch (error) {
    loginMessage.textContent =
      "Login failed. Please check your email and password.";
  }
});

// 8. LOGOUT
document.getElementById("logout-button").addEventListener("click", async () => {
  if (player && playerReady) player.pauseVideo();
  clearInterval(playCheck);
  playingSongId = null;
  await signOut(auth);
});

// 9. CHECK LOGIN AND LOAD SONGS
onAuthStateChanged(auth, async user => {
  if (!user) {
    loginScreen.hidden = false;
    musicScreen.hidden = true;
    addSection.hidden = true;
    return;
  }

  loginScreen.hidden = true;
  musicScreen.hidden = false;

  isOwner = user.uid === OWNER_UID;
  addSection.hidden = !isOwner;

  loadYouTubeAPI();

  const songsRef = ref(db, "songs");

  onValue(songsRef, async snapshot => {
    if (!snapshot.exists() && isOwner) {
      await set(songsRef, initialSongs);
      return;
    }

    songs = snapshot.val() || {};
    renderSongs();
  }, error => {
    songList.textContent = "Unable to load songs. Please try again.";
  });
});
