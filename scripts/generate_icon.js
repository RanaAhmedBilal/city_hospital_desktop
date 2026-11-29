const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  try {
    const svgPath = path.join(__dirname, '../public/hospital-logo.svg');
    const svgContent = fs.readFileSync(svgPath, 'utf8');

    // Create an offscreen window
    const win = new BrowserWindow({
      width: 512,
      height: 512,
      show: false,
      transparent: true,
      frame: false,
      webPreferences: {
        offscreen: true,
      },
    });

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body, html {
              margin: 0;
              padding: 0;
              width: 100%;
              height: 100%;
              overflow: hidden;
              background: transparent;
            }
            svg {
              width: 100%;
              height: 100%;
              display: block;
            }
          </style>
        </head>
        <body>
          ${svgContent}
        </body>
      </html>
    `;

    await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

    // Give it a moment to render
    await new Promise((r) => setTimeout(r, 600));

    const sizes = [256, 128, 64, 48, 32, 16];
    const pngBuffers = [];

    for (const size of sizes) {
      win.setSize(size, size);
      await new Promise((r) => setTimeout(r, 200));
      const image = await win.webContents.capturePage({ x: 0, y: 0, width: size, height: size });
      const pngBuf = image.toPNG();
      console.log(`Rendered ${size}x${size}: ${pngBuf.length} bytes`);
      pngBuffers.push({ size, buffer: pngBuf });
    }

    // Now package into Windows ICO format
    // ICO header: 6 bytes
    // Directory entries: 16 bytes each
    const header = Buffer.alloc(6);
    header.writeUInt16LE(0, 0); // reserved
    header.writeUInt16LE(1, 2); // type: 1 = ICO
    header.writeUInt16LE(pngBuffers.length, 4); // count

    let offset = 6 + 16 * pngBuffers.length;
    const dirEntries = [];

    for (const item of pngBuffers) {
      const entry = Buffer.alloc(16);
      const s = item.size === 256 ? 0 : item.size;
      entry.writeUInt8(s, 0); // width
      entry.writeUInt8(s, 1); // height
      entry.writeUInt8(0, 2); // color count
      entry.writeUInt8(0, 3); // reserved
      entry.writeUInt16LE(1, 4); // color planes
      entry.writeUInt16LE(32, 6); // bits per pixel
      entry.writeUInt32LE(item.buffer.length, 8); // size of image data
      entry.writeUInt32LE(offset, 12); // offset
      offset += item.buffer.length;
      dirEntries.push(entry);
    }

    const icoBuffer = Buffer.concat([
      header,
      ...dirEntries,
      ...pngBuffers.map((p) => p.buffer),
    ]);

    const buildDir = path.join(__dirname, '../build');
    if (!fs.existsSync(buildDir)) fs.mkdirSync(buildDir, { recursive: true });

    fs.writeFileSync(path.join(buildDir, 'icon.ico'), icoBuffer);
    console.log(`Successfully generated build/icon.ico (${icoBuffer.length} bytes)!`);

    // Also write high-res icon.png
    win.setSize(512, 512);
    await new Promise((r) => setTimeout(r, 200));
    const img512 = await win.webContents.capturePage({ x: 0, y: 0, width: 512, height: 512 });
    fs.writeFileSync(path.join(buildDir, 'icon.png'), img512.toPNG());
    fs.writeFileSync(path.join(__dirname, '../public/icon.png'), img512.toPNG());
    fs.writeFileSync(path.join(__dirname, '../public/favicon.ico'), icoBuffer);
    console.log('Successfully generated build/icon.png, public/icon.png, and public/favicon.ico!');

    app.quit();
  } catch (err) {
    console.error('Error generating icon:', err);
    app.exit(1);
  }
});
