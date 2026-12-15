import sharp from "sharp";

const ink = "#163c30";
const cream = "#f6f0e5";
const width = 500;
const height = 284;
const gap = 18;
const outer = 40;

function title(text, size, background, width, height, align = "start") {
  // SVG text is read from the visible room names, which can be edited.
  const label = text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  const display = size > 25;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="${background}"/>
    <text x="${align === "end" ? width - 3 : 2}" y="${Math.round((height + size * 0.72) / 2)}" font-family="${display ? "Georgia, serif" : "Arial, sans-serif"}" text-anchor="${align}" font-weight="${display ? "normal" : "bold"}" font-size="${size}" fill="${display ? ink : "#996032"}">${label}</text>
  </svg>`);
}

// Keep the camera framing from the app. Only the uniform background at
// the two horizontal margins of each canvas is trimmed for the contact sheet.
export async function roomCollection(output, rooms) {
  const full = 3 * width + 2 * gap + outer * 2;
  const top = 116,
    row = height + 82;
  const layers = [
    { left: outer, top: 22, input: title("Riad Nour", 58, cream, 500, 80) },
    {
      left: full - outer - 690,
      top: 48,
      input: title(
        "MARRAKECH     /     12 INTÉRIEURS EN 3D",
        20,
        cream,
        690,
        44,
        "end",
      ),
    },
  ];
  for (const [i, room] of rooms.entries()) {
    const x = outer + (i % 3) * (width + gap);
    const y = top + Math.floor(i / 3) * row;
    const input = await sharp(`${output}/rooms/${room.number}.png`)
      .resize(width, height, { position: "centre" })
      .png()
      .toBuffer();
    layers.push(
      { left: x, top: y, input },
      {
        left: x,
        top: y + height + 3,
        input: title(String(room.number), 18, cream, 51, 51),
      },
      {
        left: x + 51,
        top: y + height + 3,
        input: title(room.name, 29, cream, width - 137, 51),
      },
      {
        left: x + width - 86,
        top: y + height + 3,
        input: title(room.area, 18, cream, 86, 51, "end"),
      },
    );
  }
  await sharp({
    create: {
      width: full,
      height: top + row * 4,
      channels: 3,
      background: cream,
    },
  })
    .composite(layers)
    .png()
    .toFile(`${output}/collection.png`);
}
