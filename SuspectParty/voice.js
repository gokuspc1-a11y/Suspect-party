// Direct audio peers only. No external signalling service or microphone on page load.
export function voiceChat(send, notice, muted) {
  const peers = new Map();
  let stream, room, self;
  const stopPeer = (id) => {
    const peer = peers.get(id);
    if (!peer) return;
    peer.pc.close();
    peer.audio.srcObject = null;
    peer.audio.remove();
    peers.delete(id);
  };
  function stop() {
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    for (const id of peers.keys()) stopPeer(id);
  }
  function connect(id) {
    if (peers.has(id)) return peers.get(id);
    const pc = new RTCPeerConnection({ iceServers: [] });
    const audio = document.createElement("audio");
    audio.autoplay = true;
    audio.muted =
      muted.has(id) || !room.players.find((q) => q.id === id)?.speaking;
    document.body.append(audio);
    const peer = { pc, audio, pending: [] };
    peers.set(id, peer);
    for (const track of stream.getAudioTracks()) pc.addTrack(track, stream);
    pc.ontrack = (event) => {
      audio.srcObject = event.streams[0];
      audio.play().catch(() => notice("Audio per Klick aktivieren"));
    };
    pc.onicecandidate = (event) => {
      if (event.candidate) send("signal", { id, candidate: event.candidate });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed")
        notice("Direkte Sprachverbindung fehlgeschlagen");
    };
    return peer;
  }
  function allowed(id) {
    return room?.players.some((p) => p.id === id && p.voice && p.online);
  }
  function sync(next, id) {
    room = next;
    self = id;
    if (!room) return stop();
    if (!stream) return;
    for (const track of stream.getAudioTracks())
      track.enabled = !!room.players.find((q) => q.id === self)?.speaking;
    for (const [id, p] of peers) {
      if (!allowed(id)) stopPeer(id);
      else
        p.audio.muted =
          muted.has(id) || !room.players.find((q) => q.id === id)?.speaking;
    }
    if (!allowed(self)) return;
    for (const other of room.players) {
      if (other.id <= self || !allowed(other.id) || peers.has(other.id))
        continue;
      const { pc } = connect(other.id);
      pc.createOffer()
        .then((o) => pc.setLocalDescription(o))
        .then(() =>
          send("signal", { id: other.id, description: pc.localDescription }),
        )
        .catch(() => stopPeer(other.id));
    }
  }
  async function signal({ from, description, candidate }) {
    if (!stream || !allowed(from)) return;
    const { pc, pending } = connect(from);
    try {
      if (candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(candidate);
        else pending.push(candidate);
      } else if (description) {
        await pc.setRemoteDescription(description);
        for (const c of pending.splice(0)) await pc.addIceCandidate(c);
        if (description.type === "offer") {
          await pc.setLocalDescription(await pc.createAnswer());
          send("signal", { id: from, description: pc.localDescription });
        }
      }
    } catch {
      stopPeer(from);
    }
  }
  async function toggle() {
    if (stream) {
      stop();
      send("voice", { on: false });
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection)
      return notice("Sprachchat benötigt HTTPS oder localhost");
    if (
      !confirm(
        "Mikrofon freigeben und mit anderen Sprachchat-Teilnehmern dieses Raums direkt verbinden?",
      )
    )
      return;
    try {
      const code = room.code;
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      if (room?.code !== code) return stop();
      stream.getAudioTracks()[0].onended = () => {
        stop();
        send("voice", { on: false });
      };
      send("voice", { on: true });
    } catch {
      notice("Mikrofon nicht verfügbar oder Berechtigung verweigert");
    }
  }
  return { sync, signal, toggle, stop };
}
