export function cameraFixture() {
  // EAN-13 waveforms for 9400547001811 and 9300462103051.
  let count = 0;
  navigator.mediaDevices.getUserMedia = async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    const bars = count++
      ? "10101111010100111010011101000110000101001001101010110011011100101000010111001010011101100110101"
      : "10101000110100111010011101100010011101011101101010111001011100101100110100100011001101100110101";
    const draw = () => {
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 640, 320);
      ctx.fillStyle = "black";
      [...bars].forEach((v, i) => {
        if (v === "1") ctx.fillRect(82 + i * 5, 42, 5, 230);
      });
    };
    draw();
    const stream = canvas.captureStream(10);
    const timer = setInterval(
      () => (stream.active ? draw() : clearInterval(timer)),
      80,
    );
    return stream;
  };
}
